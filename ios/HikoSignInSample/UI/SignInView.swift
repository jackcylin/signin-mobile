import SwiftUI

struct SignInView: View {
    @StateObject private var auth = HikoAuth()
    @State private var email = ""

    var body: some View {
        Group {
            if auth.isLoggedIn {
                SignedInView(name: auth.customer?.firstName, onLogout: auth.logout)
            } else if let error = auth.error {
                Text(error).foregroundColor(.red)
            } else {
                signInForm
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .center)
        .padding(24)
        .background(Theme.background)
        .task { await auth.loadConfig() }
    }

    private var signInForm: some View {
        VStack(alignment: .leading, spacing: Theme.stackSpacing) {
            Text("HIKO sign-in sample")
                .font(Theme.titleFont)
                .foregroundColor(Theme.titleColor)
                .padding(.bottom, 8)

            ForEach(auth.providers, id: \.self) { provider in
                ProviderButton(provider: provider) {
                    Task { await auth.login(provider) }
                }
            }

            if auth.showEmail {
                divider
                emailField
            }
        }
    }

    private var divider: some View {
        HStack(spacing: 12) {
            Rectangle().fill(Theme.dividerColor).frame(height: 1)
            Text("or").foregroundColor(Theme.mutedText)
            Rectangle().fill(Theme.dividerColor).frame(height: 1)
        }
        .padding(.vertical, 8)
    }

    private var emailField: some View {
        HStack {
            TextField("Email address", text: $email)
                .textInputAutocapitalization(.never)
                .keyboardType(.emailAddress)
                .autocorrectionDisabled()
            Button {
                Task { await auth.loginWithEmail(email) }
            } label: {
                Image(systemName: "arrow.right")
            }
            .disabled(!email.contains("@"))
        }
        .padding(12)
        .overlay(
            RoundedRectangle(cornerRadius: Theme.fieldCornerRadius)
                .stroke(Theme.fieldBorder)
        )
    }
}
