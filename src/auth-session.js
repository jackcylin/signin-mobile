import * as WebBrowser from "expo-web-browser";

// The broker returns the session in the fragment (#hiko_session=) for web, and
// the same fragment survives a custom-scheme redirect to the app. We also accept
// the query form for robustness across platforms.
export function parseSessionFromUrl(url) {
  if (!url) return null;
  const read = (sepIndex) => {
    if (sepIndex < 0) return null;
    const tail = url.slice(sepIndex + 1).split("#")[0];
    return new URLSearchParams(tail).get("hiko_session");
  };
  return read(url.indexOf("#")) ?? read(url.indexOf("?"));
}

export function createAuthSession({
  openAuthSessionAsync = WebBrowser.openAuthSessionAsync,
  // Ephemeral by default: the native session is cookie-isolated from Safari, so
  // iOS skips the "…Wants to Use … to Sign In" consent alert. The app stays
  // logged in regardless — the broker's hiko_session is persisted separately.
  preferEphemeralSession = true,
} = {}) {
  return {
    // openAuthSessionAsync → native ASWebAuthenticationSession / Custom Tabs.
    open({ startUrl, redirectUrl }) {
      return openAuthSessionAsync(startUrl, redirectUrl, {
        preferEphemeralSession,
      });
    },
    parseSession: parseSessionFromUrl,
  };
}
