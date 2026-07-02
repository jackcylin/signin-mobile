import SwiftUI

// The sign-in client: loads config, runs the browser auth session for social or
// email one-time-code, persists the session, and fetches the customer. Mirrors
// the React Native SDK's auth client. UI binds to the @Published state.
@MainActor
final class HikoAuth: ObservableObject {
    @Published var providers: [String] = []
    @Published var showEmail = false
    @Published var isLoggedIn = false
    @Published var customer: Customer?
    @Published var busy = false
    @Published var error: String?

    struct Customer: Decodable { let firstName: String? }

    private let authSession = AuthSession()

    init() {
        isLoggedIn = KeychainStore.load() != nil
    }

    func loadConfig() async {
        do {
            let cfg = try await ConfigLoader.load(
                shop: HikoConfig.shop, configServer: HikoConfig.configServer
            )
            providers = cfg.providers
            showEmail = cfg.passwordless?.otp != false
        } catch {
            self.error = "Sign-in unavailable"
        }
    }

    func login(_ provider: String) async {
        await start([URLQueryItem(name: "provider", value: provider)])
    }

    // Email one-time-code (and passkey, offered on the broker's passwordless page).
    func loginWithEmail(_ email: String) async {
        await start([
            URLQueryItem(name: "method", value: "email"),
            URLQueryItem(name: "email", value: email),
        ])
    }

    func logout() {
        KeychainStore.clear()
        isLoggedIn = false
        customer = nil
    }

    private func start(_ methodQuery: [URLQueryItem]) async {
        var comps = URLComponents(string: "\(HikoConfig.configServer)/headless/start")!
        comps.queryItems = [
            URLQueryItem(name: "shop", value: HikoConfig.shop),
            URLQueryItem(name: "return", value: HikoConfig.appRedirect),
        ] + methodQuery
        guard let url = comps.url else { return }

        busy = true
        defer { busy = false }
        guard let token = await authSession.start(
            url: url, callbackScheme: HikoConfig.callbackScheme
        ) else { return }

        KeychainStore.save(token)
        isLoggedIn = true
        await fetchCustomer()
    }

    private func fetchCustomer() async {
        guard let token = KeychainStore.load() else { return }
        var req = URLRequest(url: URL(string: "\(HikoConfig.configServer)/headless/customer")!)
        req.httpMethod = "POST"
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        req.httpBody = try? JSONSerialization.data(
            withJSONObject: ["query": "{ customer { firstName } }"]
        )

        struct Response: Decodable {
            let data: DataField?
            struct DataField: Decodable { let customer: Customer? }
        }
        if let (data, response) = try? await URLSession.shared.data(for: req),
           (response as? HTTPURLResponse)?.statusCode == 200,
           let decoded = try? JSONDecoder().decode(Response.self, from: data) {
            customer = decoded.data?.customer
        }
    }
}
