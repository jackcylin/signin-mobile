package software.hiko.signinsample

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

// ─────────────────────────────────────────────────────────────────────────────
//  Edit this file to restyle the sign-in UI. The composables read only from
//  `Theme`, so changing colors, sizes, or shape here needs no other edits.
// ─────────────────────────────────────────────────────────────────────────────
object Theme {
    // Buttons
    val buttonBackground = Color.White
    val buttonBorder = Color(0xFFDADADA)
    val buttonCornerRadius = 10.dp
    val buttonHeight = 52.dp
    val iconSize = 22.dp
    val stackSpacing = 10.dp

    // Label
    val labelColor = Color(0xFF1A1A1A)
    val labelFontSize = 16.sp

    // Email field
    val fieldBorder = Color(0xFF999999)
    val fieldCornerRadius = 10.dp

    // Divider
    val dividerColor = Color(0xFFE5E7EB)
    val mutedText = Color(0xFF737373)

    // Screen
    val background = Color.White
    val titleColor = Color.Black
    val titleFontSize = 22.sp
}
