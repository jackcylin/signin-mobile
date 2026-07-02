# signin-mobile Native Reference Samples — Design

**Date:** 2026-07-02
**Repo:** `signin-mobile`

## Goal

Turn `signin-mobile` into a **3-sub-project** repository: the existing React
Native SDK plus two **open-source native reference sample apps** (iOS + Android)
that a merchant's developer forks, restyles by editing the source, and lifts into
their own app. All three speak the same HIKO broker protocol.

## Scope

- **Core features only:** config-driven social buttons + email one-time-code.
- **Native, editable styling:** styling lives in source (one theme file per app),
  not server-driven. Config still drives *which* methods appear.
- **Out of scope (YAGNI):** WhatsApp, consent gate, Google One Tap, a packaged/
  distributable native SDK. No broker changes (social `provider=` and email
  `method=email` are already live).

## Repository restructure (layout A)

```
signin-mobile/
  README.md          ← new top-level: what the repo is + links to each sub-project
  react-native/      ← existing src/ + demo/ + __tests__/ + jest/babel/package.json move here
  ios/               ← SwiftUI sample app
  android/           ← Jetpack Compose sample app
  docs/              ← stays at root (shared specs/plans)
```

- The npm package root moves to `react-native/`. Fix internal paths: the demo's
  `signin-mobile` dependency (`file:..` → `file:.` — it now sits beside the
  package), the Metro `react-native` pin / `node_modules` block, and any README
  references to `demo/`.
- Each sub-project gets its own README so it stands alone.
- Confirm the 77 RN tests still pass after the move.

## Shared protocol (re-implemented natively per platform)

Each native app mirrors `react-native/src/auth.js` in four small units, keeping
auth logic separate from the restyle-able UI:

| Unit | Responsibility | iOS | Android |
|---|---|---|---|
| Config | `GET /headless/config?shop=` → providers + `passwordless` flags | `URLSession` + `Codable` | `HttpURLConnection` + kotlinx.serialization |
| Auth session | open `/headless/start?…&provider=` or `&method=email&email=`; capture `hikodemo://callback#hiko_session=` | `ASWebAuthenticationSession(url:callbackURLScheme:)` | Chrome Custom Tabs + redirect `Activity` (intent-filter) |
| Storage | persist/restore/clear the opaque `hiko_session` | Keychain | `EncryptedSharedPreferences` (Keystore-backed) |
| Query | `POST /headless/customer` with `Bearer` | `URLSession` | OkHttp / `HttpURLConnection` |

**Design rule:** config drives *which* methods appear (provider list +
`passwordless.otp`); styling is native and editable. A provider with no bundled
brand icon falls back to a text button.

## iOS sample (SwiftUI)

```
ios/HikoSignInSample/
  App.swift, Config.swift            ← @main + { shop, configServer, appRedirect }
  Theme.swift                        ← ★ single edit-here styling file
  Auth/ HikoAuth.swift (ObservableObject: state + login/loginWithEmail/logout/query)
        HikoConfig.swift (Codable + loadConfig) · AuthSession.swift (ASWebAuthenticationSession)
        KeychainStore.swift
  UI/   SignInView.swift · ProviderButton.swift · SignedInView.swift
  Assets.xcassets/ (brand icons) · Info.plist (CFBundleURLTypes = the scheme)
```

`HikoAuth` is an `ObservableObject`; SwiftUI views bind to its published
`isLoggedIn` / `customer`. `ASWebAuthenticationSession` captures the callback
scheme with no AppDelegate wiring.

## Android sample (Jetpack Compose)

```
android/app/src/main/
  AndroidManifest.xml                ← scheme intent-filter + RedirectActivity
  .../Config.kt · Theme.kt           ← ★ single edit-here styling file
  .../auth/ HikoAuth.kt (ViewModel: state + login/loginWithEmail/logout/query)
           HikoConfig.kt (@Serializable + loadConfig) · AuthSession.kt (Custom Tabs)
           TokenStore.kt (EncryptedSharedPreferences) · RedirectActivity.kt
  .../ui/  SignInScreen.kt · ProviderButton.kt · SignedInScreen.kt
  res/drawable/ (brand vector drawables)
```

Custom Tabs has no direct result API; the `myapp://callback` redirect is caught by
a `RedirectActivity` (intent-filter on the scheme), which hands the token back to
the waiting `HikoAuth` flow — the standard AppAuth pattern, dependency-light.

## Theming — the "edit the source" surface

Each app centralizes **all** styling in **one well-commented file**
(`Theme.swift` / `Theme.kt`): palette (bg/text/border), corner radius, button
height, label font/size/weight, spacing, and a **per-provider brand-color map**.
UI components read only from `Theme`, so restyling = edit one file, no auth logic
touched. This is the native, editable analogue of the RN `resolve-button-style`.

## Brand icons

Bundle marks for the demo shop's providers (**google, facebook, line, apple**),
ported from the RN `provider-icons` paths, as native vector assets (iOS
imageset / Android vector drawable). Unbundled provider → text button fallback
(`Continue with X`). Adding more is documented (drop in an asset + a color).

## Config & scheme

Both samples point at the same shop + broker as the RN demo and **reuse
`hikodemo://callback`** (already allowlisted on the broker) so they run
out-of-the-box; changing shop/scheme is documented. The apps run independently, so
sharing the scheme across platforms is fine.

## Testing & verification

- **iOS:** XCTest for token-fragment parsing + config decoding; build/run in
  Simulator via `xcodebuild`; observe the login flow.
- **Android:** JUnit for token parse + config deserialization; Gradle build; run on
  an emulator.
- **Caveats:** (1) live email-OTP straight-routing needs the broker `method=email`
  change *deployed* to UAT (merged to broker `main`, not yet deployed) — social
  login works today. (2) Android verification depends on the Android SDK/emulator
  being installed on the build machine; if absent, verify to the extent the
  toolchain allows and flag the rest.

## Build order (three implementation plans)

1. **Restructure** — move RN → `react-native/`, top-level README, fix paths,
   confirm 77 RN tests pass. *(foundational, first)*
2. **iOS sample.**
3. **Android sample.**

iOS and Android are independent; recommended order restructure → iOS → Android so
the second mirrors the first's structure. Each is its own spec/plan.
