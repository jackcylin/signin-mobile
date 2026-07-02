import { renderHook, waitFor } from "@testing-library/react-native";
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

beforeEach(async () => {
  const SecureStore = require("expo-secure-store");
  await SecureStore.deleteItemAsync("hiko_session");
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

it("auto-fetches the customer after restoring a persisted session", async () => {
  const SecureStore = require("expo-secure-store");
  await SecureStore.setItemAsync("hiko_session", "tok-restored");
  const fetchSpy = jest
    .spyOn(global, "fetch")
    .mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ data: { customer: { firstName: "Grace" } } }),
    });

  const { result } = renderHook(() =>
    useHikoAuth({
      shop: "mystore.myshopify.com",
      configServer: "https://staging.signin.hiko.software",
      appRedirect: "hikodemo://callback",
    }),
  );

  await waitFor(() => expect(result.current.isLoggedIn).toBe(true));
  await waitFor(() => expect(result.current.customer).toEqual({ firstName: "Grace" }));
  expect(fetchSpy).toHaveBeenCalledWith(
    "https://staging.signin.hiko.software/headless/customer",
    expect.objectContaining({ method: "POST" }),
  );
  fetchSpy.mockRestore();
});
