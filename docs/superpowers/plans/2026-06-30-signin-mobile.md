# signin-mobile Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a reusable React Native SDK (`signin-mobile`) plus one Expo demo app that signs a customer into a Shopify store through the HIKO broker, using a native system auth session instead of an embedded WebView.

**Architecture:** Port the `signin-headless` broker protocol (plain-JS `createHeadlessAuth`) to React Native. The only behavioral change is the login transport: instead of a browser redirect, `login()` opens iOS `ASWebAuthenticationSession` / Android Custom Tabs via Expo `WebBrowser.openAuthSessionAsync(startUrl, redirectUrl)` and captures the broker's `hiko_session` from the returned custom-scheme URL. The opaque session token is persisted in `expo-secure-store`. The broker reuses the existing OAuth web client because `signin` is an OIDC broker — the app never performs provider OAuth itself.

**Tech Stack:** React Native + Expo (dev client), `expo-web-browser`, `expo-secure-store`, `expo-linking`; Jest (`jest-expo` preset) + `@testing-library/react-native`. Broker change lands in the separate `../signin` repo (Node, Vitest).

## Global Constraints

- Login transport is the native system auth session only (`openAuthSessionAsync`). No embedded `WKWebView` / Android `WebView` login path — ever.
- Public SDK API names mirror `signin-headless` (`loadConfig`, `login`, `query`, `getToken`, `logout`, `session`, `isLoggedIn`, `getLastCustomer`, `onChange`, `onLoginPhase`). Drop all popup-mode methods.
- Broker base URL: default `https://signin.hiko.software`; the demo points at the **staging** broker.
- Custom-scheme app redirect (demo): `hikodemo://callback`.
- New Shopify customer accounts only (legacy/classic not supported).
- Opaque session token persisted in `expo-secure-store` (iOS Keychain / Android Keystore); never log it.
- Broker endpoints (unchanged): `GET /headless/config?shop=`, `GET /headless/start?shop=&return=&provider=`, `POST /headless/customer`, `GET /headless/token`, `GET /headless/session`, `POST /headless/logout`.

## File Structure

```
signin-mobile/
  package.json              # SDK package "signin-mobile" (main: src/index.js)
  babel.config.js           # babel-preset-expo (for Jest + Metro)
  jest.config.js            # jest-expo preset
  jest.setup.js             # @testing-library/react-native matchers
  src/
    index.js                # public exports
    config-client.js        # GET /headless/config (verbatim from headless)
    auth-session.js         # parseSessionFromUrl + createAuthSession (Expo WebBrowser seam)
    storage.js              # createStorage (expo-secure-store seam)
    auth.js                 # createMobileAuth — broker client
    ui/
      useHikoAuth.js        # React hook wrapping createMobileAuth
      HikoSignin.jsx        # RN provider-button component
  __tests__/
    config-client.test.js
    auth-session.test.js
    storage.test.js
    auth.test.js
    auth-login.test.js
    useHikoAuth.test.jsx
    HikoSignin.test.jsx
    exports.test.js
  demo/
    package.json            # Expo app; depends on "signin-mobile": "file:.."
    app.json                # scheme: hikodemo
    metro.config.js         # watch repo root so the SDK source resolves
    App.jsx
  README.md

../signin/  (separate repo — Task 10)
  app/oidc/headless/return-url.server.js          # new pure validator
  app/oidc/headless/__tests__/return-url.test.js  # new vitest
  app/routes/headless/start.jsx                    # wire in the validator
```

---

### Task 1: SDK scaffold + Jest

**Files:**
- Create: `package.json`
- Create: `babel.config.js`
- Create: `jest.config.js`
- Create: `jest.setup.js`
- Create: `src/index.js`
- Test: `__tests__/exports.test.js`

**Interfaces:**
- Consumes: nothing.
- Produces: a runnable `npx jest` toolchain and an empty `src/index.js` module that later tasks add named exports to.

- [ ] **Step 1: Write the failing test**

`__tests__/exports.test.js`:

```js
import * as sdk from "../src/index.js";

it("exposes the SDK module object", () => {
  expect(typeof sdk).toBe("object");
});
```

- [ ] **Step 2: Create the package and tooling files**

`package.json` (note: **do not** add `"type": "module"` — `babel.config.js`/`jest.config.js` are CommonJS and Babel transforms the ESM source):

```json
{
  "name": "signin-mobile",
  "version": "0.1.0",
  "description": "Brokered social login for React Native — native system auth session (ASWebAuthenticationSession / Custom Tabs). Companion to HIKO Social Login Plus.",
  "license": "MIT",
  "main": "src/index.js",
  "scripts": {
    "test": "jest"
  },
  "peerDependencies": {
    "expo-web-browser": "*",
    "expo-secure-store": "*",
    "react": "*",
    "react-native": "*"
  },
  "devDependencies": {
    "@testing-library/react-native": "^12.4.0",
    "expo": "^52.0.0",
    "jest": "^29.7.0",
    "jest-expo": "^52.0.0",
    "react": "18.3.1",
    "react-native": "0.76.0",
    "react-test-renderer": "18.3.1"
  }
}
```

`babel.config.js`:

```js
module.exports = { presets: ["babel-preset-expo"] };
```

`jest.config.js`:

```js
module.exports = {
  preset: "jest-expo",
  setupFilesAfterEnv: ["<rootDir>/jest.setup.js"],
  transformIgnorePatterns: [
    "node_modules/(?!((jest-)?react-native|@react-native(-community)?|expo(nent)?|@expo(nent)?/.*|@testing-library/.*))",
  ],
};
```

`jest.setup.js`:

```js
import "@testing-library/react-native/extend-expect";
```

`src/index.js`:

```js
// Public exports are added as later tasks land.
export {};
```

- [ ] **Step 3: Install dependencies**

Run: `npm install`
Expected: installs without error; `node_modules/.bin/jest` exists.

- [ ] **Step 4: Run the test to verify it passes**

Run: `npx jest __tests__/exports.test.js`
Expected: PASS (1 test).

- [ ] **Step 5: Commit**

```bash
git add package.json babel.config.js jest.config.js jest.setup.js src/index.js __tests__/exports.test.js .gitignore
git commit -m "chore: scaffold signin-mobile SDK package + Jest"
```

---

### Task 2: config-client.js

**Files:**
- Create: `src/config-client.js`
- Test: `__tests__/config-client.test.js`

**Interfaces:**
- Consumes: nothing.
- Produces: `loadConfig({ configServer, shop, fetchImpl }) => Promise<object>` — GETs `${configServer}/headless/config?shop=…`, throws `Error("config_unavailable")` on non-2xx.

- [ ] **Step 1: Write the failing test**

`__tests__/config-client.test.js`:

```js
import { loadConfig } from "../src/config-client.js";

const CS = "https://staging.signin.hiko.software";
const SHOP = "mystore.myshopify.com";

it("requests the config endpoint with the shop param", async () => {
  const fetchImpl = jest.fn(async () => ({
    ok: true,
    json: async () => ({ providers: ["facebook"] }),
  }));
  const cfg = await loadConfig({ configServer: CS, shop: SHOP, fetchImpl });
  expect(fetchImpl).toHaveBeenCalledWith(
    `${CS}/headless/config?shop=${encodeURIComponent(SHOP)}`,
  );
  expect(cfg.providers).toEqual(["facebook"]);
});

it("throws config_unavailable on a non-ok response", async () => {
  const fetchImpl = jest.fn(async () => ({ ok: false }));
  await expect(loadConfig({ configServer: CS, shop: SHOP, fetchImpl }))
    .rejects.toThrow("config_unavailable");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest __tests__/config-client.test.js`
Expected: FAIL — cannot resolve `../src/config-client.js`.

- [ ] **Step 3: Write the implementation**

`src/config-client.js`:

```js
export async function loadConfig({ configServer, shop, fetchImpl = fetch }) {
  const url = `${configServer}/headless/config?shop=${encodeURIComponent(shop)}`;
  const res = await fetchImpl(url);
  if (!res.ok) throw new Error("config_unavailable");
  return res.json();
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest __tests__/config-client.test.js`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
git add src/config-client.js __tests__/config-client.test.js
git commit -m "feat: add headless config client"
```

---

### Task 3: auth-session.js (Expo WebBrowser seam)

**Files:**
- Create: `src/auth-session.js`
- Test: `__tests__/auth-session.test.js`

**Interfaces:**
- Consumes: nothing.
- Produces:
  - `parseSessionFromUrl(url) => string | null` — extracts `hiko_session` from the URL fragment (`#hiko_session=…`) or query (`?hiko_session=…`); returns `null` if absent.
  - `createAuthSession({ openAuthSessionAsync? }) => { open({ startUrl, redirectUrl }) => Promise<{ type, url? }>, parseSession }` — `open` wraps `WebBrowser.openAuthSessionAsync`; `parseSession` is `parseSessionFromUrl`.

- [ ] **Step 1: Write the failing test**

`__tests__/auth-session.test.js`:

```js
import { parseSessionFromUrl, createAuthSession } from "../src/auth-session.js";

it("parses the token from a URL fragment", () => {
  expect(parseSessionFromUrl("hikodemo://callback#hiko_session=abc123"))
    .toBe("abc123");
});

it("parses the token from a query string", () => {
  expect(parseSessionFromUrl("hikodemo://callback?hiko_session=q9"))
    .toBe("q9");
});

it("returns null when no token is present", () => {
  expect(parseSessionFromUrl("hikodemo://callback")).toBeNull();
  expect(parseSessionFromUrl(null)).toBeNull();
});

it("open() forwards startUrl and redirectUrl to openAuthSessionAsync", async () => {
  const openAuthSessionAsync = jest.fn(async () => ({
    type: "success",
    url: "hikodemo://callback#hiko_session=tok",
  }));
  const session = createAuthSession({ openAuthSessionAsync });
  const result = await session.open({
    startUrl: "https://staging.signin.hiko.software/headless/start?shop=x",
    redirectUrl: "hikodemo://callback",
  });
  expect(openAuthSessionAsync).toHaveBeenCalledWith(
    "https://staging.signin.hiko.software/headless/start?shop=x",
    "hikodemo://callback",
  );
  expect(session.parseSession(result.url)).toBe("tok");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest __tests__/auth-session.test.js`
Expected: FAIL — cannot resolve `../src/auth-session.js`.

- [ ] **Step 3: Write the implementation**

`src/auth-session.js`:

```js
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
} = {}) {
  return {
    // openAuthSessionAsync → native ASWebAuthenticationSession / Custom Tabs.
    open({ startUrl, redirectUrl }) {
      return openAuthSessionAsync(startUrl, redirectUrl);
    },
    parseSession: parseSessionFromUrl,
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest __tests__/auth-session.test.js`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add src/auth-session.js __tests__/auth-session.test.js
git commit -m "feat: add native auth-session seam + session URL parser"
```

---

### Task 4: storage.js (expo-secure-store seam)

**Files:**
- Create: `src/storage.js`
- Test: `__tests__/storage.test.js`

**Interfaces:**
- Consumes: nothing.
- Produces: `createStorage({ store? }) => { save(token) => Promise<void>, load() => Promise<string|null>, clear() => Promise<void> }` — keyed `"hiko_session"`.

- [ ] **Step 1: Write the failing test**

`__tests__/storage.test.js`:

```js
import { createStorage } from "../src/storage.js";

function memStore() {
  const m = new Map();
  return {
    setItemAsync: jest.fn(async (k, v) => { m.set(k, v); }),
    getItemAsync: jest.fn(async (k) => (m.has(k) ? m.get(k) : null)),
    deleteItemAsync: jest.fn(async (k) => { m.delete(k); }),
  };
}

it("saves, loads, and clears the token under the hiko_session key", async () => {
  const store = memStore();
  const storage = createStorage({ store });
  await storage.save("tok-1");
  expect(store.setItemAsync).toHaveBeenCalledWith("hiko_session", "tok-1");
  expect(await storage.load()).toBe("tok-1");
  await storage.clear();
  expect(await storage.load()).toBeNull();
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest __tests__/storage.test.js`
Expected: FAIL — cannot resolve `../src/storage.js`.

- [ ] **Step 3: Write the implementation**

`src/storage.js`:

```js
import * as SecureStore from "expo-secure-store";

const KEY = "hiko_session";

export function createStorage({ store = SecureStore } = {}) {
  return {
    save(token) { return store.setItemAsync(KEY, token); },
    load() { return store.getItemAsync(KEY); },
    clear() { return store.deleteItemAsync(KEY); },
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest __tests__/storage.test.js`
Expected: PASS (1 test).

- [ ] **Step 5: Commit**

```bash
git add src/storage.js __tests__/storage.test.js
git commit -m "feat: add secure-store token persistence seam"
```

---

### Task 5: auth.js — broker client (API calls + state)

**Files:**
- Create: `src/auth.js`
- Test: `__tests__/auth.test.js`

**Interfaces:**
- Consumes: `loadConfig` from `src/config-client.js`. Injected seams `authSession` (Task 3 shape) and `storage` (Task 4 shape) are passed in by the caller but are NOT exercised by this task's methods except `restore`/`_forceLogout`.
- Produces: `createMobileAuth({ shop, configServer?, appRedirect, fetchImpl?, authSession, storage }) => api` with, in this task: `loadConfig()`, `query(query, variables)`, `getToken()`, `session()`, `logout()`, `restore()`, `isLoggedIn()`, `getLastCustomer()`, `onChange(cb)`, `onLoginPhase(cb)`, and internal `_forceLogout()`. (`login()` is added in Task 6.)
  - `query` POSTs `/headless/customer` with `Authorization: Bearer <token>`, returns `json.data`, caches `data.customer` into `lastCustomer`, on 401 force-logs-out and throws `"unauthorized"`.
  - `getToken` GETs `/headless/token`, returns `{ accessToken, expiresAt }` or `null` if no token; 401 → force-logout + throw.
  - `session` GETs `/headless/session` (Bearer if present).
  - `logout` POSTs `/headless/logout` then force-logs-out.
  - `restore` loads the token from storage and emits change if found.

- [ ] **Step 1: Write the failing test**

`__tests__/auth.test.js`:

```js
import { createMobileAuth } from "../src/auth.js";

const CS = "https://staging.signin.hiko.software";
const SHOP = "mystore.myshopify.com";

function makeAuth(fetchImpl, store = new Map()) {
  return createMobileAuth({
    shop: SHOP,
    configServer: CS,
    appRedirect: "hikodemo://callback",
    fetchImpl,
    authSession: { open: jest.fn(), parseSession: jest.fn() },
    storage: {
      save: async (t) => { store.set("k", t); },
      load: async () => (store.has("k") ? store.get("k") : null),
      clear: async () => { store.delete("k"); },
    },
  });
}

it("restore() rehydrates a persisted token and emits change", async () => {
  const store = new Map([["k", "persisted"]]);
  const auth = makeAuth(jest.fn(), store);
  const onChange = jest.fn();
  auth.onChange(onChange);
  await auth.restore();
  expect(auth.isLoggedIn()).toBe(true);
  expect(onChange).toHaveBeenCalled();
});

it("query() sends the bearer token and caches the customer", async () => {
  const store = new Map([["k", "tok"]]);
  const fetchImpl = jest.fn(async () => ({
    ok: true,
    status: 200,
    json: async () => ({ data: { customer: { firstName: "Ada" } } }),
  }));
  const auth = makeAuth(fetchImpl, store);
  await auth.restore();
  const data = await auth.query("{ customer { firstName } }");
  const [url, init] = fetchImpl.mock.calls[0];
  expect(url).toBe(`${CS}/headless/customer`);
  expect(init.headers.Authorization).toBe("Bearer tok");
  expect(data.customer.firstName).toBe("Ada");
  expect(auth.getLastCustomer()).toEqual({ firstName: "Ada" });
});

it("query() on 401 clears the token and throws unauthorized", async () => {
  const store = new Map([["k", "tok"]]);
  const fetchImpl = jest.fn(async () => ({ ok: false, status: 401 }));
  const auth = makeAuth(fetchImpl, store);
  await auth.restore();
  await expect(auth.query("{ customer { id } }")).rejects.toThrow("unauthorized");
  expect(auth.isLoggedIn()).toBe(false);
  expect(store.has("k")).toBe(false);
});

it("logout() posts to /headless/logout and clears state", async () => {
  const store = new Map([["k", "tok"]]);
  const fetchImpl = jest.fn(async () => ({ ok: true, status: 200, json: async () => ({}) }));
  const auth = makeAuth(fetchImpl, store);
  await auth.restore();
  await auth.logout();
  expect(fetchImpl).toHaveBeenCalledWith(
    `${CS}/headless/logout`,
    expect.objectContaining({ method: "POST" }),
  );
  expect(auth.isLoggedIn()).toBe(false);
  expect(store.has("k")).toBe(false);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest __tests__/auth.test.js`
Expected: FAIL — cannot resolve `../src/auth.js`.

- [ ] **Step 3: Write the implementation**

`src/auth.js`:

```js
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
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest __tests__/auth.test.js`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add src/auth.js __tests__/auth.test.js
git commit -m "feat: add broker client API calls + session state"
```

---

### Task 6: auth.js — login() via native auth session

**Files:**
- Modify: `src/auth.js`
- Test: `__tests__/auth-login.test.js`

**Interfaces:**
- Consumes: the `api` from Task 5, including `_setToken`, `_emit`, `_emitPhase`, `_ctx` (`{ shop, configServer, appRedirect, authSession, storage }`).
- Produces: `api.login(provider) => Promise<boolean>`:
  - emits phase `"start"` with `{ provider }`,
  - builds `GET ${configServer}/headless/start?shop=…&return=<appRedirect>&provider=…`,
  - calls `authSession.open({ startUrl, redirectUrl: appRedirect })`,
  - on `{ type: "success", url }` with a parseable token: persists via `storage.save`, sets the token, emits change, returns `true`,
  - otherwise emits phase `"cancel"` and returns `false`.

- [ ] **Step 1: Write the failing test**

`__tests__/auth-login.test.js`:

```js
import { createMobileAuth } from "../src/auth.js";

const CS = "https://staging.signin.hiko.software";
const SHOP = "mystore.myshopify.com";

function makeAuth(authSession, store = new Map()) {
  return createMobileAuth({
    shop: SHOP,
    configServer: CS,
    appRedirect: "hikodemo://callback",
    fetchImpl: jest.fn(),
    authSession,
    storage: {
      save: async (t) => { store.set("k", t); },
      load: async () => (store.has("k") ? store.get("k") : null),
      clear: async () => { store.delete("k"); },
    },
  });
}

it("login() opens the start URL and stores the returned session", async () => {
  const store = new Map();
  const open = jest.fn(async ({ startUrl, redirectUrl }) => {
    const u = new URL(startUrl);
    expect(u.origin + u.pathname).toBe(`${CS}/headless/start`);
    expect(u.searchParams.get("shop")).toBe(SHOP);
    expect(u.searchParams.get("return")).toBe("hikodemo://callback");
    expect(u.searchParams.get("provider")).toBe("facebook");
    expect(redirectUrl).toBe("hikodemo://callback");
    return { type: "success", url: "hikodemo://callback#hiko_session=sess-9" };
  });
  const auth = makeAuth(
    { open, parseSession: (url) => new URL(url.replace("#", "?")).searchParams.get("hiko_session") },
    store,
  );
  const phases = [];
  auth.onLoginPhase((p) => phases.push(p));

  const ok = await auth.login("facebook");

  expect(ok).toBe(true);
  expect(auth.isLoggedIn()).toBe(true);
  expect(store.get("k")).toBe("sess-9");
  expect(phases).toEqual(["start"]);
});

it("login() emits cancel and returns false when dismissed", async () => {
  const auth = makeAuth({
    open: jest.fn(async () => ({ type: "cancel" })),
    parseSession: () => null,
  });
  const phases = [];
  auth.onLoginPhase((p) => phases.push(p));

  const ok = await auth.login("facebook");

  expect(ok).toBe(false);
  expect(auth.isLoggedIn()).toBe(false);
  expect(phases).toEqual(["start", "cancel"]);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest __tests__/auth-login.test.js`
Expected: FAIL — `auth.login is not a function`.

- [ ] **Step 3: Add `login` to `src/auth.js`**

Insert this method into the `api` object (e.g. immediately after `restore()`), reading context from the closure variables already in scope (`shop`, `configServer`, `appRedirect`, `authSession`, `storage`):

```js
    async login(provider) {
      emitPhase("start", { provider: provider ?? null });
      const url = new URL(`${configServer}/headless/start`);
      url.searchParams.set("shop", shop);
      url.searchParams.set("return", appRedirect);
      if (provider) url.searchParams.set("provider", provider);

      const result = await authSession.open({
        startUrl: url.toString(),
        redirectUrl: appRedirect,
      });

      const session =
        result && result.type === "success" && result.url
          ? authSession.parseSession(result.url)
          : null;

      if (!session) {
        emitPhase("cancel", { provider: provider ?? null });
        return false;
      }
      token = session;
      await storage.save(token);
      emit();
      return true;
    },
```

(The `_setToken`/`_ctx` helpers added in Task 5 are no longer needed now that `login` lives in the closure — delete them from `src/auth.js`.)

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx jest __tests__/auth-login.test.js __tests__/auth.test.js`
Expected: PASS (6 tests total).

- [ ] **Step 5: Commit**

```bash
git add src/auth.js __tests__/auth-login.test.js
git commit -m "feat: add login() via native system auth session"
```

---

### Task 7: useHikoAuth hook

**Files:**
- Create: `src/ui/useHikoAuth.js`
- Test: `__tests__/useHikoAuth.test.jsx`

**Interfaces:**
- Consumes: `createMobileAuth` (Task 5/6), `createAuthSession` (Task 3), `createStorage` (Task 4).
- Produces: `useHikoAuth({ shop, configServer, appRedirect }) => { auth, isLoggedIn, customer, login(provider), logout(), query(q,v), getToken() }`. Wires real Expo seams, subscribes to `onChange`, and calls `restore()` on mount.

- [ ] **Step 1: Write the failing test**

`__tests__/useHikoAuth.test.jsx`:

```jsx
import { renderHook, act, waitFor } from "@testing-library/react-native";
import { useHikoAuth } from "../src/ui/useHikoAuth.js";

jest.mock("expo-web-browser", () => ({ openAuthSessionAsync: jest.fn() }));
jest.mock("expo-secure-store", () => {
  const m = new Map();
  return {
    setItemAsync: jest.fn(async (k, v) => { m.set(k, v); }),
    getItemAsync: jest.fn(async (k) => (m.has(k) ? m.get(k) : null)),
    deleteItemAsync: jest.fn(async (k) => { m.delete(k); }),
  };
});

it("starts logged out and exposes login/logout callables", async () => {
  const { result } = renderHook(() =>
    useHikoAuth({
      shop: "mystore.myshopify.com",
      configServer: "https://staging.signin.hiko.software",
      appRedirect: "hikodemo://callback",
    }),
  );
  await waitFor(() => expect(result.current.isLoggedIn).toBe(false));
  expect(typeof result.current.login).toBe("function");
  expect(typeof result.current.logout).toBe("function");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest __tests__/useHikoAuth.test.jsx`
Expected: FAIL — cannot resolve `../src/ui/useHikoAuth.js`.

- [ ] **Step 3: Write the implementation**

`src/ui/useHikoAuth.js`:

```js
import { useEffect, useMemo, useState } from "react";
import { createMobileAuth } from "../auth.js";
import { createAuthSession } from "../auth-session.js";
import { createStorage } from "../storage.js";

export function useHikoAuth({ shop, configServer, appRedirect }) {
  const auth = useMemo(
    () =>
      createMobileAuth({
        shop,
        configServer,
        appRedirect,
        authSession: createAuthSession(),
        storage: createStorage(),
      }),
    [shop, configServer, appRedirect],
  );

  const [isLoggedIn, setLoggedIn] = useState(false);
  const [customer, setCustomer] = useState(null);

  useEffect(() => {
    const off = auth.onChange((a) => {
      setLoggedIn(a.isLoggedIn());
      setCustomer(a.getLastCustomer());
    });
    auth.restore();
    return off;
  }, [auth]);

  return {
    auth,
    isLoggedIn,
    customer,
    login: (provider) => auth.login(provider),
    logout: () => auth.logout(),
    query: (q, v) => auth.query(q, v),
    getToken: () => auth.getToken(),
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest __tests__/useHikoAuth.test.jsx`
Expected: PASS (1 test).

- [ ] **Step 5: Commit**

```bash
git add src/ui/useHikoAuth.js __tests__/useHikoAuth.test.jsx
git commit -m "feat: add useHikoAuth hook"
```

---

### Task 8: HikoSignin component

**Files:**
- Create: `src/ui/HikoSignin.jsx`
- Test: `__tests__/HikoSignin.test.jsx`

**Interfaces:**
- Consumes: `useHikoAuth` (Task 7).
- Produces: `<HikoSignin shop configServer appRedirect onLogin onLogout />`. Loads config on mount; renders one `Pressable` per provider (`testID={`hiko-provider-${name}`}`) that calls `login(name)`; shows `ActivityIndicator` (`testID="hiko-loading"`) while config loads; shows `testID="hiko-error"` on config failure; when signed in shows `testID="hiko-signed-in"` plus a logout button (`testID="hiko-logout"`); fires `onLogin(customer)` / `onLogout()`.

- [ ] **Step 1: Write the failing test**

`__tests__/HikoSignin.test.jsx`:

```jsx
import { render, screen, fireEvent, waitFor } from "@testing-library/react-native";
import { HikoSignin } from "../src/ui/HikoSignin.jsx";

const mockLogin = jest.fn();
let mockState;

jest.mock("../src/ui/useHikoAuth.js", () => ({
  useHikoAuth: () => mockState,
}));

beforeEach(() => {
  mockLogin.mockReset();
  mockState = {
    auth: { loadConfig: jest.fn(async () => ({ providers: ["facebook", "google"] })) },
    isLoggedIn: false,
    customer: null,
    login: mockLogin,
    logout: jest.fn(),
  };
});

it("renders a button per configured provider and logs in on press", async () => {
  render(<HikoSignin shop="mystore.myshopify.com" appRedirect="hikodemo://callback" />);
  await waitFor(() => screen.getByTestId("hiko-provider-facebook"));
  expect(screen.getByTestId("hiko-provider-google")).toBeTruthy();
  fireEvent.press(screen.getByTestId("hiko-provider-facebook"));
  expect(mockLogin).toHaveBeenCalledWith("facebook");
});

it("shows an error state when config fails", async () => {
  mockState.auth.loadConfig = jest.fn(async () => { throw new Error("config_unavailable"); });
  render(<HikoSignin shop="mystore.myshopify.com" appRedirect="hikodemo://callback" />);
  await waitFor(() => screen.getByTestId("hiko-error"));
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest __tests__/HikoSignin.test.jsx`
Expected: FAIL — cannot resolve `../src/ui/HikoSignin.jsx`.

- [ ] **Step 3: Write the implementation**

`src/ui/HikoSignin.jsx`:

```jsx
import { useEffect, useState } from "react";
import { View, Text, Pressable, ActivityIndicator } from "react-native";
import { useHikoAuth } from "./useHikoAuth.js";

export function HikoSignin({ shop, configServer, appRedirect, onLogin, onLogout }) {
  const { auth, isLoggedIn, customer, login, logout } = useHikoAuth({
    shop,
    configServer,
    appRedirect,
  });
  const [providers, setProviders] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    auth
      .loadConfig()
      .then((cfg) => active && setProviders(cfg?.providers ?? []))
      .catch(() => active && setError(true));
    return () => { active = false; };
  }, [auth]);

  useEffect(() => {
    if (isLoggedIn) onLogin?.(customer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoggedIn]);

  if (error) return <Text testID="hiko-error">Sign-in unavailable</Text>;

  if (isLoggedIn) {
    return (
      <View>
        <Text testID="hiko-signed-in">Signed in</Text>
        <Pressable testID="hiko-logout" onPress={() => logout().then(() => onLogout?.())}>
          <Text>Log out</Text>
        </Pressable>
      </View>
    );
  }

  if (!providers) return <ActivityIndicator testID="hiko-loading" />;

  return (
    <View>
      {providers.map((name) => (
        <Pressable
          key={name}
          testID={`hiko-provider-${name}`}
          onPress={() => login(name)}
        >
          <Text>Continue with {name}</Text>
        </Pressable>
      ))}
    </View>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest __tests__/HikoSignin.test.jsx`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
git add src/ui/HikoSignin.jsx __tests__/HikoSignin.test.jsx
git commit -m "feat: add HikoSignin RN component"
```

---

### Task 9: Public exports + README

**Files:**
- Modify: `src/index.js`
- Modify: `__tests__/exports.test.js`
- Create: `README.md`

**Interfaces:**
- Consumes: all prior modules.
- Produces: named exports `createMobileAuth`, `loadConfig`, `createAuthSession`, `parseSessionFromUrl`, `createStorage`, `useHikoAuth`, `HikoSignin`.

- [ ] **Step 1: Update the failing test**

Replace `__tests__/exports.test.js` with:

```js
import {
  createMobileAuth,
  loadConfig,
  createAuthSession,
  parseSessionFromUrl,
  createStorage,
  useHikoAuth,
  HikoSignin,
} from "../src/index.js";

it("exposes the full public API", () => {
  expect(typeof createMobileAuth).toBe("function");
  expect(typeof loadConfig).toBe("function");
  expect(typeof createAuthSession).toBe("function");
  expect(typeof parseSessionFromUrl).toBe("function");
  expect(typeof createStorage).toBe("function");
  expect(typeof useHikoAuth).toBe("function");
  expect(typeof HikoSignin).toBe("function");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest __tests__/exports.test.js`
Expected: FAIL — named exports are undefined.

- [ ] **Step 3: Write the exports and README**

`src/index.js`:

```js
export { createMobileAuth } from "./auth.js";
export { loadConfig } from "./config-client.js";
export { createAuthSession, parseSessionFromUrl } from "./auth-session.js";
export { createStorage } from "./storage.js";
export { useHikoAuth } from "./ui/useHikoAuth.js";
export { HikoSignin } from "./ui/HikoSignin.jsx";
```

`README.md`:

```markdown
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
```

- [ ] **Step 4: Run the full test suite**

Run: `npx jest`
Expected: PASS (all suites).

- [ ] **Step 5: Commit**

```bash
git add src/index.js __tests__/exports.test.js README.md
git commit -m "feat: public exports + README"
```

---

### Task 10: Broker — accept custom-scheme mobile redirect (in `../signin`)

**Files (in the separate `../signin` repo):**
- Create: `app/oidc/headless/return-url.server.js`
- Test: `app/oidc/headless/__tests__/return-url.test.js`
- Modify: `app/routes/headless/start.jsx` (replace the two inline return-URL validation blocks with one call to the new helper, placed after `getHeadlessAllowedOrigins`)

**Interfaces:**
- Consumes: nothing.
- Produces: `validateReturnUrl(returnUrl, allowedOrigins) => { ok: true } | { ok: false, error: string }`. Accepts https anywhere, http loopback, or a custom-scheme app redirect; enforces the allowlist (http(s) matched by `origin`, custom-scheme matched by the exact string or `scheme://host`).

**Note:** Run all commands for this task from the `../signin` directory; commit in that repo. The merchant must add `hikodemo://callback` to the shop's headless **Allowed origins** (if the admin UI rejects non-http entries, insert it directly into the shop config doc for the staging test store — verify during Task 11).

- [ ] **Step 1: Write the failing test**

`app/oidc/headless/__tests__/return-url.test.js`:

```js
import { describe, it, expect } from "vitest";
import { validateReturnUrl } from "../return-url.server.js";

describe("validateReturnUrl", () => {
  it("accepts an allowlisted custom-scheme app redirect", () => {
    expect(validateReturnUrl("hikodemo://callback", ["hikodemo://callback"]))
      .toEqual({ ok: true });
  });

  it("rejects a custom scheme that is not allowlisted", () => {
    expect(validateReturnUrl("evil://callback", ["hikodemo://callback"]))
      .toEqual({ ok: false, error: "return_not_allowed" });
  });

  it("still accepts an allowlisted https origin", () => {
    expect(validateReturnUrl("https://shop.com/account", ["https://shop.com"]))
      .toEqual({ ok: true });
  });

  it("accepts http loopback when allowlisted", () => {
    expect(validateReturnUrl("http://localhost:5173/cb", ["http://localhost:5173"]))
      .toEqual({ ok: true });
  });

  it("rejects http non-loopback origins", () => {
    expect(validateReturnUrl("http://shop.com/cb", ["http://shop.com"]))
      .toEqual({ ok: false, error: "invalid_return" });
  });

  it("rejects a missing or unparseable return", () => {
    expect(validateReturnUrl("", [])).toEqual({ ok: false, error: "no_return" });
    expect(validateReturnUrl("::::", [])).toEqual({ ok: false, error: "invalid_return" });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run (from `../signin`): `npx vitest run app/oidc/headless/__tests__/return-url.test.js`
Expected: FAIL — cannot resolve `../return-url.server.js`.

- [ ] **Step 3: Write the helper**

`app/oidc/headless/return-url.server.js`:

```js
/**
 * Validate a headless return URL.
 *
 * Allowed shapes: https anywhere; http loopback (localhost / 127.0.0.1 / ::1);
 * or a custom-scheme mobile app redirect (e.g. hikodemo://callback). Custom
 * schemes have no network MITM exposure — the OS routes the scheme straight to
 * the registered app — and the token rides in the fragment, never sent to a
 * server.
 *
 * Allowlist match: http(s) by origin; custom-scheme by the exact string or its
 * `scheme://host` form (their `.origin` is the opaque "null").
 *
 * @param {string} returnUrl
 * @param {string[]} allowedOrigins
 * @returns {{ ok: true } | { ok: false, error: string }}
 */
export function validateReturnUrl(returnUrl, allowedOrigins) {
  if (!returnUrl) return { ok: false, error: "no_return" };

  let u;
  try {
    u = new URL(returnUrl);
  } catch {
    return { ok: false, error: "invalid_return" };
  }

  const isHttps = u.protocol === "https:";
  const isHttpLoopback =
    u.protocol === "http:" &&
    ["localhost", "127.0.0.1", "::1"].includes(u.hostname);
  const isCustomScheme = u.protocol !== "https:" && u.protocol !== "http:";

  if (!isHttps && !isHttpLoopback && !isCustomScheme) {
    return { ok: false, error: "invalid_return" };
  }

  const allowed = isCustomScheme
    ? allowedOrigins.includes(returnUrl) ||
      allowedOrigins.includes(`${u.protocol}//${u.host}`)
    : allowedOrigins.includes(u.origin);

  if (!allowed) return { ok: false, error: "return_not_allowed" };
  return { ok: true };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run (from `../signin`): `npx vitest run app/oidc/headless/__tests__/return-url.test.js`
Expected: PASS (6 tests).

- [ ] **Step 5: Wire the helper into `start.jsx`**

In `app/routes/headless/start.jsx`:

1. Add the import near the other `../../oidc/headless/...` imports:

```js
import { validateReturnUrl } from "../../oidc/headless/return-url.server.js";
```

2. Delete the early return-URL validation block (the `if (!returnUrl) {…}` check and the `let parsedReturn; try { parsedReturn = new URL(returnUrl); … } catch {…}` block that enforces https/loopback).

3. Replace the later allowlist block:

```js
  const allowedOrigins = await getHeadlessAllowedOrigins(shop);
  if (!allowedOrigins.includes(parsedReturn.origin)) {
    logger.debug("[headless/start] return origin not allowed origin=", parsedReturn.origin, "shop=", shop);
    return new Response(JSON.stringify({ error: "return_not_allowed" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }
```

with:

```js
  const allowedOrigins = await getHeadlessAllowedOrigins(shop);
  const returnCheck = validateReturnUrl(returnUrl, allowedOrigins);
  if (!returnCheck.ok) {
    logger.debug("[headless/start] return rejected error=", returnCheck.error, "shop=", shop);
    return new Response(JSON.stringify({ error: returnCheck.error }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }
```

(`parsedReturn` is no longer referenced after this; the `returnUrl` string is what gets stored in `createState`, which is unchanged. Reordering means return validation now runs after the entitlement/client checks — acceptable.)

- [ ] **Step 6: Run the broker headless tests**

Run (from `../signin`): `npx vitest run app/oidc/headless`
Expected: PASS (existing suites + the new `return-url.test.js`).

- [ ] **Step 7: Commit (in the `../signin` repo)**

```bash
cd ../signin
git add app/oidc/headless/return-url.server.js app/oidc/headless/__tests__/return-url.test.js app/routes/headless/start.jsx
git commit -m "feat(headless): accept allowlisted custom-scheme mobile redirect"
cd -
```

---

### Task 11: Expo demo app (iOS + Android)

**Files:**
- Create: `demo/` via `create-expo-app`, then add/replace `demo/App.jsx`, `demo/app.json`, `demo/metro.config.js`, `demo/package.json` dependency entry.

**Interfaces:**
- Consumes: the published SDK surface (`HikoSignin` from `signin-mobile`).
- Produces: a runnable Expo dev-client app demonstrating the store login flow on both platforms. (No unit tests — verified manually.)

- [ ] **Step 1: Scaffold the demo app**

Run:
```bash
npx create-expo-app@latest demo --template blank
cd demo
npx expo install expo-web-browser expo-secure-store expo-linking
npm install signin-mobile@file:..
cd -
```

- [ ] **Step 2: Configure the URL scheme and Metro resolution**

`demo/app.json` — set the scheme (merge into the existing `expo` block):

```json
{
  "expo": {
    "name": "signin-mobile-demo",
    "slug": "signin-mobile-demo",
    "scheme": "hikodemo",
    "ios": { "bundleIdentifier": "software.hiko.signinmobiledemo" },
    "android": { "package": "software.hiko.signinmobiledemo" }
  }
}
```

`demo/metro.config.js` — watch the repo root so the local SDK source resolves:

```js
const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");

const projectRoot = __dirname;
const repoRoot = path.resolve(projectRoot, "..");

const config = getDefaultConfig(projectRoot);
config.watchFolders = [repoRoot];
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, "node_modules"),
  path.resolve(repoRoot, "node_modules"),
];
module.exports = config;
```

- [ ] **Step 3: Write the demo screen**

`demo/App.jsx`:

```jsx
import { useState } from "react";
import { SafeAreaView, View, Text, Button, StyleSheet } from "react-native";
import { HikoSignin } from "signin-mobile";

// Fill in a *.myshopify.com that has HIKO installed + providers configured.
const SHOP = "your-shop.myshopify.com";
const CONFIG_SERVER = "https://staging.signin.hiko.software";
const APP_REDIRECT = "hikodemo://callback";

export default function App() {
  const [customer, setCustomer] = useState(null);

  return (
    <SafeAreaView style={styles.root}>
      <Text style={styles.title}>HIKO sign-in demo</Text>
      <HikoSignin
        shop={SHOP}
        configServer={CONFIG_SERVER}
        appRedirect={APP_REDIRECT}
        onLogin={(c) => setCustomer(c)}
        onLogout={() => setCustomer(null)}
      />
      {customer ? (
        <View style={styles.card}>
          <Text>Signed in as {customer.firstName ?? "(unknown)"}</Text>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, padding: 24, gap: 16, justifyContent: "center" },
  title: { fontSize: 20, fontWeight: "600" },
  card: { padding: 12, borderRadius: 8, backgroundColor: "#eef" },
});
```

- [ ] **Step 4: Manual verification (iOS + Android)**

Prerequisites: a staging test store with HIKO installed + providers configured; `hikodemo://callback` added to that shop's headless Allowed origins (Task 10 note); `SHOP` set in `demo/App.jsx`.

Run (each in its own terminal, from `demo/`):
```bash
npx expo run:ios      # builds the dev client and launches the iOS simulator
npx expo run:android  # builds the dev client and launches an Android emulator/device
```

Verify on each platform:
1. The provider buttons render (driven by `/headless/config`).
2. Tapping Facebook opens the **system auth session** (ASWebAuthenticationSession sheet on iOS / Custom Tab on Android), not an in-app WebView.
3. Completing Facebook returns to the app and shows "Signed in as …".
4. Killing and relaunching the app keeps you signed in (token restored from secure store).
5. Log out returns to the provider buttons.

Expected: all five hold on both platforms.

- [ ] **Step 5: Commit**

```bash
git add demo
git commit -m "feat: Expo demo app for iOS + Android store login"
```

---

## Self-Review

**Spec coverage:**
- Reusable RN SDK mirroring headless API → Tasks 2–9.
- Native system auth session (no WebView) → Tasks 3, 6, 11.
- Reuse OAuth web client via broker → Task 10 + login flow (Task 6); no per-provider native code (dynamic config in Task 8).
- One Expo codebase, both platforms → Task 11.
- Token persistence in secure store → Tasks 4, 5 (`restore`), 6 (`save`).
- Error handling (cancel, config_unavailable, 401) → Tasks 5, 6, 8.
- Testing via injected seams → Tasks 3–8.
- Broker custom-scheme dependency → Task 10.
- Demo test store placeholder → Task 11 (`your-shop.myshopify.com`).
- Scheme registration → Task 11 (`app.json`).

**Placeholder scan:** No TBD/TODO; every code step shows complete code; the only literal placeholder is the intentional `your-shop.myshopify.com` demo value, per spec.

**Type consistency:** `createMobileAuth` seam shape (`authSession.open`/`parseSession`, `storage.save`/`load`/`clear`) is consistent across Tasks 3–7. `login()` returns `boolean`; phases are `"start"`/`"cancel"`. `validateReturnUrl` return shape `{ ok, error }` is consistent between Task 10 helper and its `start.jsx` call site. Component `testID`s match between Task 8 implementation and its test.
```
