import SwiftUI

// ─────────────────────────────────────────────────────────────────────────────
//  Edit this file to restyle the sign-in UI. The views read only from `Theme`,
//  so changing colors, fonts, sizes, or shape here needs no other edits.
// ─────────────────────────────────────────────────────────────────────────────
enum Theme {
    // Buttons
    static let buttonBackground = Color.white
    static let buttonBorder = Color(white: 0.85)
    static let buttonCornerRadius: CGFloat = 10
    static let buttonHeight: CGFloat = 50
    static let iconSize: CGFloat = 22
    static let stackSpacing: CGFloat = 10

    // Label
    static let labelColor = Color(white: 0.1)
    static let labelFont = Font.system(size: 16, weight: .semibold)

    // Email field
    static let fieldBorder = Color(white: 0.6)
    static let fieldCornerRadius: CGFloat = 10

    // Divider
    static let dividerColor = Color(white: 0.9)
    static let mutedText = Color(white: 0.45)

    // Screen
    static let background = Color.white
    static let titleColor = Color.black
    static let titleFont = Font.system(size: 22, weight: .bold)
}
