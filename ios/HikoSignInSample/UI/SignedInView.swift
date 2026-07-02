import SwiftUI

struct SignedInView: View {
    let name: String?
    let onLogout: () -> Void

    var body: some View {
        VStack(spacing: 16) {
            Text("Signed in as \(name ?? "customer")")
                .font(.title3)
            Button("Log out", action: onLogout)
        }
    }
}
