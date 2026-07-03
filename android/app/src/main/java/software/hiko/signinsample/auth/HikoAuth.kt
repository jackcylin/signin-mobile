package software.hiko.signinsample.auth

import android.app.Application
import android.content.Context
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import software.hiko.signinsample.Config
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder

// The sign-in client: loads config, runs the Custom Tab auth session for social or
// email one-time-code, persists the session, and fetches the customer. Mirrors the
// React Native SDK's auth client. Compose observes the mutableStateOf fields.
class HikoAuth(app: Application) : AndroidViewModel(app) {
    var providers by mutableStateOf<List<String>>(emptyList()); private set
    var showEmail by mutableStateOf(true); private set
    var isLoggedIn by mutableStateOf(false); private set
    var customerName by mutableStateOf<String?>(null); private set
    var error by mutableStateOf<String?>(null); private set

    private val store = TokenStore(app)
    private val json = Json { ignoreUnknownKeys = true }

    init {
        isLoggedIn = store.load() != null
    }

    fun loadConfig() = viewModelScope.launch {
        try {
            val cfg = withContext(Dispatchers.IO) {
                ConfigLoader.load(Config.SHOP, Config.CONFIG_SERVER)
            }
            providers = cfg.providers
            showEmail = cfg.passwordless?.otp != false
        } catch (e: Exception) {
            error = "Sign-in unavailable"
        }
    }

    fun login(context: Context, provider: String) =
        start(context, "provider=" + enc(provider))

    // Email one-time-code (and passkey, offered on the broker's passwordless page).
    fun loginWithEmail(context: Context, email: String) =
        start(context, "method=email&email=" + enc(email))

    fun logout() {
        store.clear()
        isLoggedIn = false
        customerName = null
    }

    private fun start(context: Context, methodQuery: String) = viewModelScope.launch {
        val url = "${Config.CONFIG_SERVER}/headless/start" +
            "?shop=${enc(Config.SHOP)}&return=${enc(Config.APP_REDIRECT)}&$methodQuery"
        val token = AuthSession.start(context, url) ?: return@launch
        store.save(token)
        isLoggedIn = true
        fetchCustomer()
    }

    private suspend fun fetchCustomer() {
        val token = store.load() ?: return
        val name = withContext(Dispatchers.IO) {
            runCatching {
                val connection = URL("${Config.CONFIG_SERVER}/headless/customer")
                    .openConnection() as HttpURLConnection
                connection.requestMethod = "POST"
                connection.doOutput = true
                connection.setRequestProperty("Content-Type", "application/json")
                connection.setRequestProperty("Authorization", "Bearer $token")
                connection.outputStream.use {
                    it.write("""{"query":"{ customer { firstName } }"}""".toByteArray())
                }
                val body = connection.inputStream.bufferedReader().readText()
                json.decodeFromString<CustomerResponse>(body)
            }.getOrNull()?.data?.customer?.firstName
        }
        if (name != null) customerName = name
    }

    @Serializable
    private data class CustomerResponse(val data: Data? = null) {
        @Serializable data class Data(val customer: Customer? = null)
        @Serializable data class Customer(val firstName: String? = null)
    }

    private fun enc(value: String) = URLEncoder.encode(value, "UTF-8")
}
