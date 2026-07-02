package software.hiko.signinsample

// Point these at your shop and broker. `appRedirect`'s scheme + host must match the
// RedirectActivity intent-filter in AndroidManifest.xml and be allowlisted for the
// shop on the broker.
object Config {
    const val SHOP = "store-with-products.myshopify.com"
    const val CONFIG_SERVER = "https://signin.uat.hiko.software"
    const val APP_REDIRECT = "hikodemo://callback"
}
