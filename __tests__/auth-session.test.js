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
    { preferEphemeralSession: true },
  );
  expect(session.parseSession(result.url)).toBe("tok");
});
