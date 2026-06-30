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

it("logout clears the cached customer so a later login re-fetches", async () => {
  const store = new Map([["k", "tok"]]);
  const fetchImpl = jest.fn(async () => ({
    ok: true,
    status: 200,
    json: async () => ({ data: { customer: { firstName: "Ada" } } }),
  }));
  const auth = makeAuth(fetchImpl, store);
  await auth.restore();
  await auth.query("{ customer { firstName } }");
  expect(auth.getLastCustomer()).toEqual({ firstName: "Ada" });
  await auth.logout();
  expect(auth.getLastCustomer()).toBeNull();
});

it("session() on 401 clears the token and throws unauthorized", async () => {
  const store = new Map([["k", "tok"]]);
  const fetchImpl = jest.fn(async () => ({ ok: false, status: 401 }));
  const auth = makeAuth(fetchImpl, store);
  await auth.restore();
  await expect(auth.session()).rejects.toThrow("unauthorized");
  expect(auth.isLoggedIn()).toBe(false);
  expect(store.has("k")).toBe(false);
});
