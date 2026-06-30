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

  const api = {
    loadConfig() {
      return _loadConfig({ configServer, shop, fetchImpl });
    },

    async restore() {
      const t = await storage.load();
      if (t) { token = t; emit(); }
      return token;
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
      await storage.clear();
      emit();
    },

    // Exposed for Task 6 (login) to set state after a successful auth session.
    _setToken(t) { token = t; },
    _emit: emit,
    _emitPhase: emitPhase,
    _ctx: { get shop() { return shop; }, get configServer() { return configServer; }, get appRedirect() { return appRedirect; }, authSession, storage },

    onChange(cb) { listeners.add(cb); return () => listeners.delete(cb); },
    onLoginPhase(cb) { phaseListeners.add(cb); return () => phaseListeners.delete(cb); },
  };

  return api;
}
