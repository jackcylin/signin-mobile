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
