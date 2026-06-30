# signin-mobile

Brokered social login for React Native (Expo). The companion to
[signin-headless](../signin-headless): same HIKO broker, same providers, but
login runs through the **native system auth session** —
`ASWebAuthenticationSession` on iOS, Chrome Custom Tabs on Android — via Expo
`WebBrowser.openAuthSessionAsync`. No embedded WebView, no native Facebook/Google
SDK, and the existing OAuth web client is reused because `signin` is an OIDC
broker.

## Usage

```jsx
import { HikoSignin } from "signin-mobile";

export default function SignIn() {
  return (
    <HikoSignin
      shop="your-shop.myshopify.com"
      configServer="https://staging.signin.hiko.software"
      appRedirect="hikodemo://callback"
      onLogin={(customer) => console.log("Signed in", customer)}
      onLogout={() => console.log("Signed out")}
    />
  );
}
```

The app must register the `hikodemo` URL scheme (see `demo/app.json`) and the
broker must allowlist `hikodemo://callback` for the shop.

## Public API

`createMobileAuth`, `useHikoAuth`, `HikoSignin`, `loadConfig`,
`createAuthSession`, `parseSessionFromUrl`, `createStorage`. The
`createMobileAuth` surface mirrors `signin-headless`: `loadConfig`, `login`,
`query`, `getToken`, `logout`, `session`, `isLoggedIn`, `getLastCustomer`,
`onChange`, `onLoginPhase`, plus `restore` (rehydrate the persisted session).
