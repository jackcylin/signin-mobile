# HIKO Sign-In — iOS reference sample (SwiftUI)

A small, open-source SwiftUI app showing native sign-in through
[HIKO Social Login Plus](https://apps.shopify.com/): config-driven social buttons
plus email one-time-code. **Fork it, restyle the source, and lift the pieces into
your app.** It's a reference — not a packaged SDK.

## What it demonstrates

- Fetch the shop's enabled providers from the broker (`/headless/config`)
- Social sign-in and email OTP via `ASWebAuthenticationSession` (the system browser)
- Persisting the opaque `hiko_session` in the Keychain
- A customer query through the broker (`/headless/customer`)

## Run it

The project is generated from `project.yml` with [XcodeGen](https://github.com/yonyk/XcodeGen)
(keeps the repo free of a bulky `.xcodeproj`):

```sh
brew install xcodegen        # once
cd ios
xcodegen                     # generates HikoSignInSample.xcodeproj
open HikoSignInSample.xcodeproj      # then run in Xcode, or:
xcodebuild -scheme HikoSignInSample \
  -destination 'platform=iOS Simulator,name=iPhone 8' build
```

## Configure

- **`HikoSignInSample/Config.swift`** — set `shop`, `configServer`, `appRedirect`,
  and `callbackScheme`. The scheme must be registered in `project.yml`
  (`CFBundleURLTypes`) and allowlisted for the shop on the broker.

## Restyle

- **`HikoSignInSample/Theme.swift`** — all colors, fonts, sizes, and shape. The
  views read only from `Theme`, so this is the only file you edit to rebrand.
- **Brand icons** live in `Assets.xcassets`. Add a provider by dropping in an
  imageset and listing its name in `ProviderButton.bundledIcons`; providers
  without an icon fall back to a text button.

## Layout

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
