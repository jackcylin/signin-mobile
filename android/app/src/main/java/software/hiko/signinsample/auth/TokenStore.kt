package software.hiko.signinsample.auth

import android.content.Context
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey

// Stores the opaque hiko_session token in EncryptedSharedPreferences (backed by
// the Android Keystore). The token is a bearer token for the broker, not a
// provider secret, but encryption keeps it out of backups and other apps.
class TokenStore(context: Context) {
    private val prefs = run {
        val masterKey = MasterKey.Builder(context)
            .setKeyScheme(MasterKey.KeyScheme.AES256_GCM)
            .build()
        EncryptedSharedPreferences.create(
            context,
            "hiko_session_store",
            masterKey,
            EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
            EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM,
        )
    }

    fun save(token: String) = prefs.edit().putString(KEY, token).apply()
    fun load(): String? = prefs.getString(KEY, null)
    fun clear() = prefs.edit().remove(KEY).apply()

    private companion object {
        const val KEY = "hiko_session"
    }
}
