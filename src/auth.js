import { loadConfig as _loadConfig } from "./config-client.js";

export function createMobileAuth({
  shop,
  configServer = "https://signin.hiko.software",
  appRedirect,
  fetchImpl = fetch,
  authSession,
  storage,
} = {}) {
  let token = null;
  let lastCustomer = null;
  const listeners = new Set();
  const phaseListeners = new Set();
  const emit = () => listeners.forEach((cb) => cb(api));
  const emitPhase = (phase, detail) =>
    phaseListeners.forEach((cb) => cb(phase, detail));

  // Open the broker auth session for one sign-in method and capture the returned
  // hiko_session. Social passes `provider`; passwordless passes `method`
  // (email/whatsapp) — the broker routes the browser to the matching flow, which
  // completes back to the same custom-scheme redirect regardless of method.
  const runStart = async ({ provider = null, method = null, email = null }) => {
    emitPhase("start", { provider, method });
    const url = new URL(`${configServer}/headless/start`);
    url.searchParams.set("shop", shop);
    url.searchParams.set("return", appRedirect);
    if (provider) url.searchParams.set("provider", provider);
    if (method) url.searchParams.set("method", method);
    if (email) url.searchParams.set("email", email);

    const result = await authSession.open({
      startUrl: url.toString(),
      redirectUrl: appRedirect,
    });
    const session =
      result && result.type === "success" && result.url
        ? authSession.parseSession(result.url)
        : null;

    if (!session) {
      emitPhase("cancel", { provider, method });
      return false;
    }
    token = session;
    await storage.save(token);
    emit();
    return true;
  };

  const api = {
    loadConfig() {
      return _loadConfig({ configServer, shop, fetchImpl });
    },

    async restore() {
      const t = await storage.load();
      if (t) { token = t; emit(); }
      return token;
    },

    login(provider) {
      return runStart({ provider: provider ?? null });
    },

    // Email one-time-code (and passkey, offered on the broker's passwordless page).
    loginWithEmail(email) {
      return runStart({ method: "email", email });
    },

    // WhatsApp one-time-code.
    loginWithWhatsapp() {
      return runStart({ method: "whatsapp" });
    },

    isLoggedIn() { return token !== null; },
    getLastCustomer() { return lastCustomer; },

    async query(query, variables) {
      const res = await fetchImpl(`${configServer}/headless/customer`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ query, variables }),
      });
      if (res.status === 401) { await api._forceLogout(); throw new Error("unauthorized"); }
      if (!res.ok) throw new Error(`query_failed:${res.status}`);
      const json = await res.json();
      if (json?.data?.customer) lastCustomer = json.data.customer;
      return json.data;
    },

    async getToken() {
      if (!token) return null;
      const res = await fetchImpl(`${configServer}/headless/token`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) { await api._forceLogout(); throw new Error("unauthorized"); }
      if (!res.ok) throw new Error(`token_failed:${res.status}`);
      return res.json();
    },

    async session() {
      const headers = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;
      const res = await fetchImpl(`${configServer}/headless/session`, { headers });
      if (res.status === 401) { await api._forceLogout(); throw new Error("unauthorized"); }
      if (!res.ok) throw new Error(`session_failed:${res.status}`);
      return res.json();
    },

    async logout() {
      await fetchImpl(`${configServer}/headless/logout`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });
      await api._forceLogout();
    },

    async _forceLogout() {
      token = null;
      lastCustomer = null;
      await storage.clear();
      emit();
    },

    onChange(cb) { listeners.add(cb); return () => listeners.delete(cb); },
    onLoginPhase(cb) { phaseListeners.add(cb); return () => phaseListeners.delete(cb); },
  };

  return api;
}
