import Foundation

// The subset of /headless/config the sample uses: which providers to show and
// whether email one-time-code is enabled. Styling is native (see Theme).
struct WidgetConfig: Decodable {
    let providers: [String]
    let passwordless: Passwordless?

    struct Passwordless: Decodable {
        let otp: Bool?
    }
}

enum ConfigLoader {
    static func load(shop: String, configServer: String) async throws -> WidgetConfig {
        var comps = URLComponents(string: "\(configServer)/headless/config")!
        comps.queryItems = [URLQueryItem(name: "shop", value: shop)]
        let (data, response) = try await URLSession.shared.data(from: comps.url!)
        guard (response as? HTTPURLResponse)?.statusCode == 200 else {
            throw URLError(.badServerResponse)
        }
        return try JSONDecoder().decode(WidgetConfig.self, from: data)
    }
}
