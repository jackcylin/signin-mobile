package software.hiko.signinsample.auth

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder

// The subset of /headless/config the sample uses: which providers to show and
// whether email one-time-code is enabled. Styling is native (see Theme).
@Serializable
data class WidgetConfig(
    val providers: List<String> = emptyList(),
    val passwordless: Passwordless? = null,
) {
    @Serializable
    data class Passwordless(val otp: Boolean = true)
}

object ConfigLoader {
    private val json = Json { ignoreUnknownKeys = true }

    // Blocking network call — invoke from a background dispatcher.
    fun load(shop: String, configServer: String): WidgetConfig {
        val encodedShop = URLEncoder.encode(shop, "UTF-8")
        val connection = URL("$configServer/headless/config?shop=$encodedShop")
            .openConnection() as HttpURLConnection
        connection.requestMethod = "GET"
        connection.inputStream.bufferedReader().use { reader ->
            return json.decodeFromString(reader.readText())
        }
    }
}
