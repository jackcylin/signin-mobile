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

it("loginWithEmail() opens start with method=email&email and stores the session", async () => {
  const store = new Map();
  const open = jest.fn(async ({ startUrl }) => {
    const u = new URL(startUrl);
    expect(u.origin + u.pathname).toBe(`${CS}/headless/start`);
    expect(u.searchParams.get("method")).toBe("email");
    expect(u.searchParams.get("email")).toBe("shopper@example.com");
    expect(u.searchParams.get("provider")).toBeNull();
    return { type: "success", url: "hikodemo://callback#hiko_session=e-1" };
  });
  const auth = makeAuth(
    { open, parseSession: (url) => new URL(url.replace("#", "?")).searchParams.get("hiko_session") },
    store,
  );
  const ok = await auth.loginWithEmail("shopper@example.com");
  expect(ok).toBe(true);
  expect(store.get("k")).toBe("e-1");
});

it("loginWithWhatsapp() opens start with method=whatsapp and no provider", async () => {
  const open = jest.fn(async ({ startUrl }) => {
    const u = new URL(startUrl);
    expect(u.searchParams.get("method")).toBe("whatsapp");
    expect(u.searchParams.get("provider")).toBeNull();
    expect(u.searchParams.get("email")).toBeNull();
    return { type: "success", url: "hikodemo://callback#hiko_session=w-1" };
  });
  const auth = makeAuth({
    open,
    parseSession: (url) => new URL(url.replace("#", "?")).searchParams.get("hiko_session"),
  });
  expect(await auth.loginWithWhatsapp()).toBe(true);
  expect(auth.isLoggedIn()).toBe(true);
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
