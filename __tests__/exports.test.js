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
