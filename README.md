# signin-mobile

**Native social & passwordless sign-in for Shopify storefronts — on React Native, iOS, and Android — powered by [HIKO Social Login Plus](https://apps.shopify.com/).**

HIKO Social Login Plus is a Shopify app that adds social and passwordless sign-in
to a storefront. This repository brings the same sign-in methods into a mobile
app: you render **native buttons**, and the login itself runs in the platform's
**system authentication session** against the HIKO broker.

No embedded WebView. No bundled provider SDK. No client secret in the app — the
app only ever holds an opaque session token.

## Contents

- [Pick your stack](#pick-your-stack)
- [How it works](#how-it-works)
- [React Native — the npm package](#react-native--the-npm-package)
- [iOS — SwiftUI reference sample](#ios--swiftui-reference-sample)
- [Android — Jetpack Compose reference sample](#android--jetpack-compose-reference-sample)
- [Theming](#theming)
- [Requirements](#requirements)
- [License](#license)

## Pick your stack

| Folder | What it is | Reach for it when… |
|---|---|---|
| **[`react-native/`](./react-native)** | The published **npm package** (`signin-mobile`): a drop-in `<HikoSignin/>` component and `useHikoAuth` hook, plus an Expo demo app. | Your app is React Native (Expo or bare). |
| **[`ios/`](./ios)** | An open-source **SwiftUI reference app** (social + email OTP) you fork, restyle in source, and lift into your app. | Your app is native iOS and you want to own the code. |
| **[`android/`](./android)** | An open-source **Jetpack Compose reference app** (social + email OTP) you fork and restyle in source. | Your app is native Android and you want to own the code. |

The React Native folder is a **packaged, installable SDK**. The two native folders
are **reference implementations, not packaged SDKs** — a team on any native stack
can see exactly how to talk to the broker and adapt the UI to their brand by
editing one theme file, with no auth logic touched.

## How it works

The flow is identical across all three sub-projects:

1. **Discover** — fetch the shop's enabled providers from the broker
   (`GET /headless/config`).
2. **Authenticate** — on a button tap, open the system auth session
   (`ASWebAuthenticationSession` on iOS, Chrome Custom Tabs on Android,
   `expo-web-browser` on React Native) at `/headless/start`. The broker runs the
   social OAuth or email one-time-code flow entirely in the trusted system browser.
3. **Capture** — the broker redirects to the app's custom URL scheme with an
   opaque `hiko_session` in the URL fragment, persisted in the Keychain / Keystore
   / SecureStore.
4. **Query** — call the Customer Account API (GraphQL) through the broker using
   that token as a bearer credential.

Because the entire OAuth/OTP exchange happens in the system browser against the
broker, a **web-only** social OAuth app is all a merchant needs — no native
Google/Facebook SDK, no native OAuth client, and no provider secret or access
token ever inside your app.

```
┌─────────────────────────┐
│  Your mobile app        │
│  ┌───────────────────┐  │   1. GET /headless/config?shop=…
│  │  native buttons,  │──┼──────────────────────────────────►  HIKO broker
│  │  styled locally / │  │      providers, passwordless flags
│  │  from config      │◄─┼──────────────────────────────────
│  └─────────┬─────────┘  │
│            │ tap         │
│            ▼             │   2. open system auth session (/headless/start?…)
│  ┌───────────────────┐  │──────────────────────────────────►  broker → Shopify
│  │ ASWebAuthSession /│  │      Customer Accounts → provider / email OTP
│  │ Custom Tabs /     │◄─┼──────────────────────────────────
│  │ expo-web-browser  │  │   3. redirect → myapp://callback#hiko_session=…
│  └─────────┬─────────┘  │
│            ▼             │   4. token stored in Keychain / Keystore / SecureStore
│  ┌───────────────────┐  │
│  │  secure storage   │  │   5. query customer via POST /headless/customer
│  └───────────────────┘  │
└─────────────────────────┘
```

---

## React Native — the npm package

The official React Native companion to HIKO Social Login Plus. Renders native
buttons; runs the OAuth/OTP step in `ASWebAuthenticationSession` (iOS) / Chrome
Custom Tabs (Android) via `expo-web-browser`. Works in Expo and bare RN.

- ✅ Google, Facebook, Apple, LINE, and 20+ social providers
- ✅ Email one-time-code, WhatsApp, and passkey (passwordless)
- ✅ Buttons styled from the merchant's HIKO dashboard (theme, shape, brand icons)
- ✅ Marketing/terms consent gate honored automatically
- ✅ Opaque session persisted in the Keychain / Keystore (`expo-secure-store`)
- ✅ Customer Account API GraphQL queries through the broker

### Installation

```sh
npm install signin-mobile
```

Then the peer dependencies. In an **Expo** project:

```sh
npx expo install expo-web-browser expo-secure-store react-native-svg
```

In a **bare React Native** project:

```sh
npm install expo-web-browser expo-secure-store react-native-svg
# one-time: enable Expo modules in a non-Expo RN app
npx install-expo-modules@latest
npx pod-install        # iOS
```

Requires **React Native 0.7x+** (Expo SDK 50+ recommended; tested on Expo SDK 56).

### Deep-link (URL scheme) setup

Login returns to your app via a **custom URL scheme** (e.g. `myapp://callback`).
The scheme you pass as `appRedirect` must be registered by the app **and**
allowlisted on the broker for the shop.

**Expo (managed / dev client)** — in `app.json` / `app.config.js`:

```json
{
  "expo": {
    "scheme": "myapp",
    "plugins": ["expo-web-browser", "expo-secure-store"]
  }
}
```

Build a dev client or standalone build (`npx expo run:ios` / `run:android`) — the
custom-scheme redirect does not work in Expo Go, which owns `exp://`.

**Bare RN — iOS** — register the scheme in `ios/<App>/Info.plist`:

```xml
<key>CFBundleURLTypes</key>
<array>
  <dict>
    <key>CFBundleURLSchemes</key>
    <array><string>myapp</string></array>
  </dict>
</array>
```

**Bare RN — Android** — add an intent-filter to your main activity in
`android/app/src/main/AndroidManifest.xml`:

```xml
<activity android:name=".MainActivity" android:launchMode="singleTask" ...>
  <intent-filter>
    <action android:name="android.intent.action.VIEW" />
    <category android:name="android.intent.category.DEFAULT" />
    <category android:name="android.intent.category.BROWSABLE" />
    <data android:scheme="myapp" />
  </intent-filter>
</activity>
```

### Quick start

```jsx
import { HikoSignin } from "signin-mobile";

export default function SignInScreen() {
  return (
    <HikoSignin
      shop="your-shop.myshopify.com"
      configServer="https://signin.hiko.software"
      appRedirect="myapp://callback"
      onLogin={(customer) => console.log("Signed in as", customer?.firstName)}
      onLogout={() => console.log("Signed out")}
    />
  );
}
```

`HikoSignin` handles the whole lifecycle: loads the shop config, renders the
styled provider buttons + passwordless entries, runs the auth session, persists
and restores the session, and fires signed-in / signed-out callbacks.

| Prop           | Type                 | Description                                                          |
| -------------- | -------------------- | ------------------------------------------------------------------- |
| `shop`         | `string` (required)  | The `*.myshopify.com` domain with HIKO Social Login Plus installed. |
| `configServer` | `string`             | Broker base URL. Defaults to `https://signin.hiko.software`.        |
| `appRedirect`  | `string` (required)  | Your app's custom-scheme return URL, e.g. `myapp://callback`.       |
| `onLogin`      | `(customer) => void` | Fires once when a customer is signed in (with customer data).       |
| `onLogout`     | `() => void`         | Fires on every signed-in → signed-out transition.                   |

> **Allowlist your redirect.** `appRedirect` must be in the shop's headless
> **Allowed origins** in the HIKO admin, or the broker rejects login with
> `invalid_return` (scheme not accepted) or `return_not_allowed` (not allowlisted).

### Server-driven appearance & methods

Everything the widget shows comes from `/headless/config`, so merchants control it
from the HIKO dashboard with no app release: **`styles`** (theme, shape, format,
sizes, per-button overrides; brand icons rendered from vendored SVG via
`react-native-svg`), **`providers`** (ordered enabled list), **`passwordless`**
(`{ otp, whatsapp, passkey }`), and **`consent`** (`{ enabled, defaultChecked }` —
blocks sign-in until ticked).

### Custom UI with `useHikoAuth`

Build your own UI and skip `<HikoSignin>`:

```jsx
import { useHikoAuth } from "signin-mobile";

const {
  isLoggedIn, customer,
  login,             // (provider) => Promise<boolean>
  loginWithEmail,    // (email)    => Promise<boolean>
  loginWithWhatsapp,
  logout,
  query,
} = useHikoAuth({
  shop: "your-shop.myshopify.com",
  configServer: "https://signin.hiko.software",
  appRedirect: "myapp://callback",
});
```

Once signed in, run Customer Account API GraphQL through the broker:

```js
const data = await query(`
  { customer { firstName lastName emailAddress { emailAddress } } }
`);
```

`query` attaches the persisted session as a bearer token and calls
`/headless/customer`; a `401` clears the session and signs the user out.

### Exports

```js
import {
  HikoSignin,          // drop-in component
  useHikoAuth,         // hook: state + login/logout for custom UIs
  createMobileAuth,    // low-level auth client (no React)
  loadConfig,          // fetch /headless/config
  createAuthSession,   // wrap expo-web-browser (ephemeral session by default)
  parseSessionFromUrl, // extract hiko_session from a return URL
  createStorage,       // expo-secure-store token storage
} from "signin-mobile";
```

`createMobileAuth` exposes the headless client behind the hook:
`loadConfig`, `restore`, `login(provider)`, `loginWithEmail(email)`,
`loginWithWhatsapp()`, `query(q, vars?)`, `getToken()`, `session()`, `logout()`,
`isLoggedIn()`, `getLastCustomer()`, `onChange(cb)`, `onLoginPhase(cb)`.

### Troubleshooting

| Symptom                                 | Cause & fix                                                                                     |
| --------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `invalid_return`                        | Broker doesn't accept your redirect scheme; ensure custom-scheme returns are on and allowlisted. |
| `return_not_allowed`                    | `appRedirect` valid but not in the shop's headless **Allowed origins**. Add it in the HIKO admin. |
| Login returns to a blank app            | Custom scheme not registered (Info.plist / Manifest / Expo `scheme`), or you're in Expo Go. Use a dev/standalone build. |
| iOS "Wants to Use … to Sign In" prompt  | Auth session is non-ephemeral. `createAuthSession` defaults to `preferEphemeralSession: true`; pass `false` for shared-Safari SSO. |
| No buttons render                       | Shop isn't entitled or has no providers enabled in HIKO Social Login Plus.                      |

See [`react-native/README.md`](./react-native/README.md) for the full reference.

---

## iOS — SwiftUI reference sample

A small, open-source SwiftUI app showing native sign-in through HIKO: config-driven
social buttons plus email one-time-code. **Fork it, restyle the source, and lift
the pieces into your app.** It's a reference, not a packaged SDK.

**Demonstrates:** fetching enabled providers from `/headless/config`; social +
email-OTP sign-in via `ASWebAuthenticationSession`; persisting the opaque
`hiko_session` in the Keychain; a customer query through `/headless/customer`.

### Run it

The project is generated from `project.yml` with
[XcodeGen](https://github.com/yonyk/XcodeGen), keeping the repo free of a bulky
`.xcodeproj`:

```sh
brew install xcodegen        # once
cd ios
xcodegen                     # generates HikoSignInSample.xcodeproj
open HikoSignInSample.xcodeproj      # then run in Xcode, or:
xcodebuild -scheme HikoSignInSample \
  -destination 'platform=iOS Simulator,name=iPhone 8' build
```

### Configure & restyle

- **`HikoSignInSample/Config.swift`** — set `shop`, `configServer`, `appRedirect`,
  and `callbackScheme`. The scheme must be registered in `project.yml`
  (`CFBundleURLTypes`) and allowlisted for the shop on the broker.
- **`HikoSignInSample/Theme.swift`** — all colors, fonts, sizes, and shape. Views
  read only from `Theme`, so this is the only file you edit to rebrand.
- **Brand icons** live in `Assets.xcassets`. Add a provider by dropping in an
  imageset and listing its name in `ProviderButton.bundledIcons`; providers
  without an icon fall back to a text button.

### Layout

```
HikoSignInSample/
  App.swift · Config.swift · Theme.swift        ← entry, config, styling
  Auth/  HikoAuth.swift        (state + login/logout/query)
         HikoConfig.swift      (/headless/config model + loader)
         AuthSession.swift     (ASWebAuthenticationSession + token parse)
         KeychainStore.swift   (session storage)
  UI/    SignInView.swift · ProviderButton.swift · SignedInView.swift
  Assets.xcassets/             (brand marks)
```

> Email one-time-code routing needs the broker's `method=email` support live on the
> `configServer` you point at. Social login works against any HIKO broker.

---

## Android — Jetpack Compose reference sample

A small, open-source Jetpack Compose app showing native sign-in through HIKO:
config-driven social buttons plus email one-time-code. **Fork it, restyle the
source, and lift the pieces into your app.** It's a reference, not a packaged SDK.

> **Status:** the source is complete and mirrors the verified iOS sample, but it
> has **not been compiled on the machine it was authored on** (no Android SDK
> there). Build it in Android Studio, which generates the Gradle wrapper and
> resolves dependencies. Expect at most minor version/import nits.

**Demonstrates:** fetching enabled providers from `/headless/config`; social +
email-OTP sign-in via **Chrome Custom Tabs**; capturing the `hikodemo://callback`
redirect with a `RedirectActivity`; persisting the opaque `hiko_session` in
`EncryptedSharedPreferences` (Keystore); a customer query through
`/headless/customer`.

### Run it

Requires **Android Studio** (Koala+ / AGP 8.5) and **JDK 17**.

```sh
# Open the android/ folder in Android Studio and press Run, or from the CLI once
# the Gradle wrapper exists:
gradle wrapper            # first time, if you don't use Android Studio
./gradlew installDebug    # build + install on a running emulator/device
```

### Configure & restyle

- **`app/src/main/java/software/hiko/signinsample/Config.kt`** — set `SHOP`,
  `CONFIG_SERVER`, and `APP_REDIRECT`. The redirect scheme/host must match the
  `RedirectActivity` intent-filter in `AndroidManifest.xml` and be allowlisted for
  the shop on the broker.
- **`Theme.kt`** — all colors, sizes, and shape. Composables read only from
  `Theme`, so this is the only file you edit to rebrand.
- **Brand icons** are vector drawables in `res/drawable/` (`ic_google`, …). Add a
  provider by dropping in `ic_<name>.xml` and mapping it in
  `ProviderButton.BRAND_ICONS`; providers without an icon fall back to a text button.

### Layout

```
app/src/main/
  AndroidManifest.xml
  java/software/hiko/signinsample/
    Config.kt · Theme.kt · MainActivity.kt · RedirectActivity.kt
    auth/  HikoAuth.kt        (ViewModel: state + login/logout/query)
           HikoConfig.kt      (/headless/config model + loader)
           AuthSession.kt     (Custom Tabs + token parse)
           TokenStore.kt      (EncryptedSharedPreferences)
    ui/    SignInScreen.kt · ProviderButton.kt · SignedInScreen.kt
  res/drawable/               (brand marks)
```

> Email one-time-code routing needs the broker's `method=email` support live on the
> `CONFIG_SERVER` you point at. Social login works against any HIKO broker.

---

## Theming

Each app centralizes **all** styling in one place — `Theme.swift` / `Theme.kt`, or
the merchant's HIKO dashboard config for React Native. Palette, corner radius,
button height, typography, spacing, and a per-provider brand-color map all live
there; UI components read only from it, so restyling means editing a single
surface with no auth logic touched. A provider with no bundled brand icon falls
back to a `Continue with …` text button.

## Requirements

A Shopify shop with **HIKO Social Login Plus installed and configured**, with the
app's redirect scheme allowlisted for that shop. Each sub-project's README (linked
above) covers its own dependencies, setup, and how to point the sample at your shop.

## License

MIT
