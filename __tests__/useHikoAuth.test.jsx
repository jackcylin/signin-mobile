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
