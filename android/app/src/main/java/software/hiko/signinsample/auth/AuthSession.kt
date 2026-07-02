package software.hiko.signinsample.auth

import android.content.Context
import android.net.Uri
import androidx.browser.customtabs.CustomTabsIntent
import kotlinx.coroutines.CompletableDeferred

// Opens the broker login flow in a Chrome Custom Tab and awaits the hiko_session
// from the redirect. Custom Tabs have no result API, so RedirectActivity (which
// owns the hikodemo://callback intent-filter) completes the pending await.
object AuthSession {
    @Volatile
    private var pending: CompletableDeferred<String?>? = null

    suspend fun start(context: Context, url: String): String? {
        val deferred = CompletableDeferred<String?>()
        pending = deferred
        CustomTabsIntent.Builder().build().launchUrl(context, Uri.parse(url))
        return deferred.await()
    }

    // Called by RedirectActivity when the broker returns to the custom scheme.
    fun onRedirect(uri: Uri) {
        pending?.complete(parseSession(uri))
        pending = null
    }

    // The token rides in the URL fragment (#hiko_session=…); accept the query form too.
    fun parseSession(uri: Uri): String? {
        uri.fragment?.split("&")?.forEach { part ->
            val eq = part.indexOf('=')
            if (eq > 0 && part.substring(0, eq) == "hiko_session") {
                return Uri.decode(part.substring(eq + 1))
            }
        }
        return uri.getQueryParameter("hiko_session")
    }
}
