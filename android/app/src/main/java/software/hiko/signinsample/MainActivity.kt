package software.hiko.signinsample

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.viewModels
import software.hiko.signinsample.auth.HikoAuth
import software.hiko.signinsample.ui.SignInScreen

class MainActivity : ComponentActivity() {
    private val auth: HikoAuth by viewModels()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        auth.loadConfig()
        setContent {
            SignInScreen(auth)
        }
    }
}
