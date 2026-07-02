import Foundation

// Point these at your shop and broker. `appRedirect`'s scheme must be registered
// in Info.plist (CFBundleURLTypes) and allowlisted for the shop on the broker.
enum HikoConfig {
    static let shop = "store-with-products.myshopify.com"
    static let configServer = "https://signin.uat.hiko.software"
    static let appRedirect = "hikodemo://callback"
    static let callbackScheme = "hikodemo"
}
