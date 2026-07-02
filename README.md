# signin-mobile

**Native sign-in for Shopify storefronts, powered by [HIKO Social Login Plus](https://apps.shopify.com/) — across React Native, iOS, and Android.**

HIKO Social Login Plus is a Shopify app that adds social and passwordless sign-in
to a storefront. This repository brings those same sign-in methods into a mobile
app: your app shows **native buttons**, and the login step runs in the platform's
**system authentication session** against the HIKO broker. There's no embedded
WebView, no bundled provider SDK, and no client secret in the app — only an opaque
session token.

## Sub-projects

| Folder | What it is | Use it when… |
|---|---|---|
| **[`react-native/`](./react-native)** | The published **npm package** (`signin-mobile`) — a drop-in `<HikoSignin/>` component and `useHikoAuth` hook — plus an Expo demo app. | Your app is React Native (Expo or bare RN). |
| **[`ios/`](./ios)** | An open-source **SwiftUI reference app** (social + email OTP) you fork and restyle in source, then lift into your app. | Your app is native iOS and you want to own the code. |
| **[`android/`](./android)** | An open-source **Jetpack Compose reference app** (social + email OTP) you fork and restyle in source. | Your app is native Android and you want to own the code. |

The two native folders are **reference implementations**, not a packaged SDK —
they exist so a team on any native stack can see exactly how to talk to the broker
and adapt the UI to their brand by editing the source.

## How it works (all three)

1. Fetch the shop's enabled providers from the broker (`/headless/config`).
2. On a button tap, open the system auth session
   (`ASWebAuthenticationSession` / Chrome Custom Tabs / `expo-web-browser`) at
   `/headless/start`. The broker runs the provider or email one-time-code flow.
3. The broker returns to the app's custom URL scheme with an opaque
   `hiko_session`, stored in the Keychain / Keystore / SecureStore.
4. Query Customer Account API GraphQL through the broker with that token.

Because the whole OAuth/OTP exchange happens in the system browser against the
broker, a **web-only** social OAuth app is all a merchant needs — no native
Google/Facebook SDK or native OAuth client.

## Requirements

A Shopify shop with **HIKO Social Login Plus installed and configured**, and the
app's redirect scheme allowlisted for that shop. See each sub-project's README for
setup.

## License

MIT
