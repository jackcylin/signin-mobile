package software.hiko.signinsample.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import software.hiko.signinsample.R
import software.hiko.signinsample.Theme

// Providers with a bundled brand drawable. Add one by dropping res/drawable/ic_<x>.xml
// and mapping it here; providers without an icon fall back to a text-only button.
private val BRAND_ICONS = mapOf(
    "google" to R.drawable.ic_google,
    "facebook" to R.drawable.ic_facebook,
    "line" to R.drawable.ic_line,
    "apple" to R.drawable.ic_apple,
)

@Composable
fun ProviderButton(provider: String, onClick: () -> Unit) {
    OutlinedButton(
        onClick = onClick,
        modifier = Modifier
            .fillMaxWidth()
            .height(Theme.buttonHeight),
        shape = RoundedCornerShape(Theme.buttonCornerRadius),
        border = BorderStroke(1.dp, Theme.buttonBorder),
        colors = ButtonDefaults.outlinedButtonColors(containerColor = Theme.buttonBackground),
    ) {
        BRAND_ICONS[provider]?.let { iconRes ->
            Image(
                painter = painterResource(iconRes),
                contentDescription = null,
                modifier = Modifier.size(Theme.iconSize),
            )
            Spacer(Modifier.width(10.dp))
        }
        Text(
            text = "Continue with ${displayName(provider)}",
            color = Theme.labelColor,
            fontSize = Theme.labelFontSize,
            fontWeight = FontWeight.SemiBold,
        )
    }
}

private fun displayName(provider: String): String =
    if (provider == "line") "LINE" else provider.replaceFirstChar { it.uppercase() }
