import SwiftUI

// One social button: the brand mark (when bundled) plus "Continue with <Provider>".
// Restyle via Theme; add a provider by dropping an asset into Assets.xcassets and
// listing its name in `bundledIcons`.
struct ProviderButton: View {
    let provider: String
    let action: () -> Void

    private static let bundledIcons: Set<String> = ["google", "facebook", "line", "apple"]

    private var displayName: String {
        provider == "line" ? "LINE" : provider.capitalized
    }

    var body: some View {
        Button(action: action) {
            HStack(spacing: 10) {
                if Self.bundledIcons.contains(provider) {
                    Image(provider)
                        .resizable()
                        .scaledToFit()
                        .frame(width: Theme.iconSize, height: Theme.iconSize)
                }
                Text("Continue with \(displayName)")
                    .font(Theme.labelFont)
                    .foregroundColor(Theme.labelColor)
            }
            .frame(maxWidth: .infinity)
            .frame(height: Theme.buttonHeight)
            .background(Theme.buttonBackground)
            .clipShape(RoundedRectangle(cornerRadius: Theme.buttonCornerRadius))
            .overlay(
                RoundedRectangle(cornerRadius: Theme.buttonCornerRadius)
                    .stroke(Theme.buttonBorder)
            )
        }
    }
}
