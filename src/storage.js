import * as SecureStore from "expo-secure-store";

const KEY = "hiko_session";

export function createStorage({ store = SecureStore } = {}) {
  return {
    save(token) { return store.setItemAsync(KEY, token); },
    load() { return store.getItemAsync(KEY); },
    clear() { return store.deleteItemAsync(KEY); },
  };
}
