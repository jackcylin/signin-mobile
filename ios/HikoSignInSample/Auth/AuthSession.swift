import AuthenticationServices
import UIKit

// Opens the broker login flow in ASWebAuthenticationSession (the trusted system
// browser) and extracts the hiko_session from the returned custom-scheme URL.
final class AuthSession: NSObject, ASWebAuthenticationPresentationContextProviding {
    // Retained for the session's lifetime — an ASWebAuthenticationSession is
    // cancelled if its owner is deallocated before completion.
    private var session: ASWebAuthenticationSession?

    func start(url: URL, callbackScheme: String) async -> String? {
        await withCheckedContinuation { continuation in
            DispatchQueue.main.async {
                let session = ASWebAuthenticationSession(
                    url: url,
                    callbackURLScheme: callbackScheme
                ) { callbackURL, _ in
                    continuation.resume(returning: callbackURL.flatMap(Self.parseSession))
                }
                session.presentationContextProvider = self
                // Private session → iOS skips the "…Wants to Use…" consent alert.
                session.prefersEphemeralWebBrowserSession = true
                self.session = session
                session.start()
            }
        }
    }

    func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
        UIApplication.shared.connectedScenes
            .compactMap { $0 as? UIWindowScene }
            .flatMap { $0.windows }
            .first { $0.isKeyWindow } ?? ASPresentationAnchor()
    }

    // The broker returns the token in the URL fragment (#hiko_session=…); accept
    // the query form too for robustness.
    static func parseSession(from url: URL) -> String? {
        let comps = URLComponents(url: url, resolvingAgainstBaseURL: false)
        func read(_ raw: String?) -> String? {
            guard let raw else { return nil }
            return URLComponents(string: "?\(raw)")?.queryItems?
                .first { $0.name == "hiko_session" }?.value
        }
        return read(comps?.fragment)
            ?? comps?.queryItems?.first { $0.name == "hiko_session" }?.value
    }
}
