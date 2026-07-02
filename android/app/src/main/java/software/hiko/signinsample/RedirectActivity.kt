package software.hiko.signinsample

import android.app.Activity
import android.os.Bundle
import software.hiko.signinsample.auth.AuthSession

// Receives the broker's hikodemo://callback redirect from the Custom Tab, hands the
// token to AuthSession, and finishes immediately (no UI). MainActivity is
// singleTask, so it stays underneath and resumes with the updated state.
class RedirectActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        intent?.data?.let { AuthSession.onRedirect(it) }
        finish()
    }
}
