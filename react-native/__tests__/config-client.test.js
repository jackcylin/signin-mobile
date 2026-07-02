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
