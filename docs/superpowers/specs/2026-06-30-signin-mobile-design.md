# signin-mobile — Design

**Date:** 2026-06-30
**Status:** Approved (brainstorming) → ready for implementation planning

## Summary

`signin-mobile` brings the same brokered social-login flow that `signin-headless`
gives headless web storefronts to **React Native** apps. It ports the
`signin-headless` broker protocol verbatim, but replaces the browser-redirect
login with a **native system authentication session** (iOS
`ASWebAuthenticationSession`, Android Custom Tabs) via Expo's
`WebBrowser.openAuthSessionAsync`.

The deliverable is a **reusable React Native SDK** (`signin-mobile`) plus one
**Expo dev-client demo app** that runs on both iOS and Android to demonstrate the
network store login flow.

## Goals

- Reusable RN SDK whose public API mirrors `signin-headless` (low mental overhead
  for anyone who already knows the web component).
- Login runs through a **native system auth session** — not an embedded
  `WKWebView`/Android `WebView` — so provider OAuth pages render in the
  system browser and stay policy-compliant (Facebook embedded-webview limits,
  Google `disallowed_useragent`).
- **Reuse the existing OAuth web client.** Because `signin` is an OIDC *broker*,
  the native app only ever talks to the HIKO broker domain; the Facebook/Google
  OAuth exchange happens broker↔provider on the already-registered **web**
  `redirect_uri`. No native Facebook/Google SDK or per-provider native code.
- One Expo codebase produces both the iOS and the Android demo app.

## Non-goals

- No embedded-WebView login path.
- No native Facebook/Google SDK integration.
- No support for legacy/classic Shopify customer accounts (new customer accounts
  only — same constraint as `signin-headless`).
- No popup login mode (web-only concept; dropped).

## Background / reference

`signin-headless` (`../signin-headless`) is the web reference. Its broker client
`src/auth.js` (`createHeadlessAuth`) is **plain JS** with all browser-coupled
behavior isolated behind overridable seams (`_navigate`, `_getHash`,
`hasPendingCallback`, …). This makes it directly portable to React Native: keep
the broker HTTP calls, swap the navigation/callback seam for a native auth
session.

### Broker protocol (unchanged, all on `configServer`, default `https://signin.hiko.software`)

| Endpoint | Purpose |
|---|---|
| `GET /headless/config?shop=` | Which providers to show + appearance |
| `GET /headless/start?shop=&return=&provider=` | Begin login; broker drives provider OAuth, then redirects to `return` carrying `hiko_session=<token>` |
| `POST /headless/customer` (Bearer) | GraphQL customer query |
| `GET /headless/token` (Bearer) | `{ accessToken, expiresAt }` for direct Customer Account API use |
| `GET /headless/session` (Bearer) | Session info |
| `POST /headless/logout` (Bearer) | Invalidate session |

## Architecture

### Repo layout (SDK at root, demo in subfolder — mirrors `signin-headless`)

```
signin-mobile/
  package.json              # SDK package "signin-mobile"
  src/
    index.js                # public exports
    auth.js                 # createMobileAuth — broker client (ported)
    config-client.js        # GET /headless/config (verbatim from headless)
    auth-session.js         # Expo WebBrowser seam (replaces _navigate/_getHash)
    storage.js              # expo-secure-store token persistence
    ui/
      HikoSignin.jsx        # RN provider-button component (≈ web <hiko-signin>)
      useHikoAuth.js        # idiomatic RN hook
      icons.jsx             # provider icons (ported)
      styles.js             # (ported/adapted)
      i18n.js               # (ported)
  __tests__/                # Jest unit/component tests
  demo/                     # Expo dev-client app (iOS + Android)
    App.jsx
    app.json                # scheme: hikodemo
  README.md
```

### Modules

1. **`auth.js` — `createMobileAuth({ shop, configServer, appRedirect })`**
   The broker client. Public methods mirror `signin-headless`:
   - `loadConfig()`
   - `login(provider)` — **the rewritten core** (see Data flow)
   - `query(gql, vars)` / `getToken()` / `logout()` / `session()` — identical
     Bearer fetch calls
   - `isLoggedIn()` / `getLastCustomer()` / `onChange(cb)` / `onLoginPhase(cb)`
   - Removed vs web: popup mode, `_openPopup`, `_postToOpener`, `_closeSelf`,
     `isPopupCallback`, `completePopupCallback`.

2. **`config-client.js`** — `loadConfig({ configServer, shop, fetchImpl })`,
   verbatim from headless.

3. **`auth-session.js`** — thin seam over Expo
   `WebBrowser.openAuthSessionAsync(startUrl, returnUrl)`. Injectable so tests can
   supply a fake. Owns: opening the system auth session, returning the captured
   redirect URL, and parsing `hiko_session` from the URL (fragment **or** query,
   for robustness across platforms).

4. **`storage.js`** — persist/read/clear the opaque session token in
   `expo-secure-store` (iOS Keychain / Android Keystore). Injectable seam.

5. **`ui/HikoSignin.jsx`** — RN component: loads config, renders provider buttons,
   calls `login`, surfaces `onLogin`/`onLogout`. RN/JSX, not a web custom element.

6. **`ui/useHikoAuth.js`** — hook wrapping the client: `{ isLoggedIn, customer,
   login, logout, loading }`.

## Data flow — login

1. `<HikoSignin shop=…>` mounts → `loadConfig()` → render provider buttons
   (Facebook/Google/… decided by the broker; no per-provider native code).
2. User taps Facebook → `login('facebook')`.
3. SDK builds `GET /headless/start?shop=&return=<appRedirect>&provider=facebook`
   and calls `openAuthSessionAsync(startUrl, appRedirect)` → system auth session
   (ASWebAuthenticationSession / Custom Tabs) → broker → Facebook consent →
   broker callback → redirect to `hikodemo://callback#hiko_session=…`.
4. Auth session captures the redirect and returns the URL to JS. SDK parses
   `hiko_session`, writes it to secure storage, sets in-memory token, emits
   `onLogin`.
5. App reads customer via `query("{ customer { … } }")`; `getToken()` available
   for direct Customer Account API calls.
6. `logout()` → `POST /headless/logout` + clear secure storage + clear in-memory
   token.

On app launch, the SDK rehydrates the token from secure storage so a previously
signed-in customer stays signed in.

## Differences from the web client (deliberate)

- **Token persistence:** web keeps the token in memory only; mobile persists the
  opaque session token in `expo-secure-store` so login survives app restart.
- **Callback mechanism:** web reads the URL fragment + `history.replaceState`;
  mobile reads the redirect URL returned by the auth session and parses the
  token from fragment or query.

## Error handling

- User dismisses the auth session → `onLoginPhase('cancel')`, no error UI.
- `config_unavailable` → component renders empty/error state.
- `query` / `getToken` returns 401 → clear token (memory + storage), require
  re-login.
- Redirect URL missing the token → surface `no_session`.
- Network errors surfaced to the UI layer.

## Testing

Mirror the headless seam-injection approach. The auth-session and storage layers
are injectable, so unit tests use a mock `fetch` + mock auth-session to verify:
`login()` builds the correct start URL and parses the token; token is persisted
and rehydrated; 401 clears the token; cancel emits the cancel phase. UI tested
with `@testing-library/react-native`. Runner: **Jest** (RN ecosystem).

## Dependencies

- `expo` (dev client), `expo-web-browser`, `expo-secure-store`, `expo-linking`
- React Native + React
- Dev: `jest`, `@testing-library/react-native`

## Open questions / external dependencies

1. **Broker must accept the mobile redirect URI.** The current `/headless/start`
   validates `return` against the http "Allowed origins" list. The mobile
   `return` is a custom scheme (`hikodemo://callback`), which is not an http
   origin. **Resolution: a small change to the `signin` broker** (`app/oidc/headless`)
   to allow the app's custom-scheme redirect is acceptable and in scope. The demo
   points at the **staging broker** to validate end-to-end. Confirm whether the
   broker returns `hiko_session` in the fragment or query for custom-scheme
   returns, and that the auth session receives it intact on both platforms.
2. **Demo test store.** A `*.myshopify.com` with HIKO Social Login Plus installed
   and providers configured is required. The demo ships with a placeholder
   `your-shop.myshopify.com` in app config; the real store domain is filled in
   later.
3. **Scheme registration.** `hikodemo` scheme declared in `demo/app.json`; Expo
   generates the iOS URL types and Android intent filters.

## Why reusing the OAuth web client works (rationale, for reviewers)

`signin` is an OIDC **broker**. From Facebook's perspective the OAuth originates
from the broker's registered **web** `redirect_uri` (`begin-upstream.server.js`
→ `buildRedirectUri`). The native app only ever talks to the broker domain; it
never performs the provider OAuth itself. Therefore the existing web OAuth client
is reused as-is, and no native Facebook/Google client or SDK is needed. The
provider consent page renders inside the **system** auth session (sanctioned),
not an embedded WebView (policy-restricted).
