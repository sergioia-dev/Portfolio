import GoogleOAuthProvider, {
  usernameFromGoogleEmail,
} from "../../../src/module/auth/util/google_oauth_provider";
import type { OAuthProviderConfig } from "../../../src/module/auth/util/oauth_provider";

const config: OAuthProviderConfig = {
  clientId: "google-client-id",
  clientSecret: "google-client-secret",
  callbackUrl: "https://api.test/auth/google/callback",
};

const createProvider = (overrides: Partial<typeof config> = {}) =>
  new GoogleOAuthProvider({ ...config, ...overrides });

const responseOf = (body: unknown, ok = true, status = 200) =>
  ({ ok, status, json: async () => body }) as Response;

const originalFetch = global.fetch;

afterEach(() => {
  global.fetch = originalFetch;
  jest.restoreAllMocks();
});

test("usernameFromGoogleEmail sanitizes the email local part", () => {
  expect(usernameFromGoogleEmail("John.Doe+tag@example.com")).toBe("john-doe-tag");
  expect(usernameFromGoogleEmail("--A__B..C--@example.com")).toBe("a-b-c");
  expect(usernameFromGoogleEmail("UPPER@example.com")).toBe("upper");
  expect(usernameFromGoogleEmail(null)).toBe("user");
  expect(usernameFromGoogleEmail("!!!@example.com")).toBe("user");
  expect(usernameFromGoogleEmail("@example.com")).toBe("user");
});

test("usernameFromGoogleEmail truncates to 39 characters without a trailing hyphen", () => {
  const longLocalPart = `${"a".repeat(38)}-b@example.com`;
  const username = usernameFromGoogleEmail(longLocalPart);

  expect(username).toBe("a".repeat(38));
  expect(username).toHaveLength(38);
  expect(usernameFromGoogleEmail(`${"b".repeat(50)}@example.com`)).toHaveLength(39);
});

test("Google provider requires client id, secret and callback URL", () => {
  expect(createProvider().isConfigured()).toBe(true);
  expect(createProvider({ clientId: null }).isConfigured()).toBe(false);
  expect(createProvider({ clientSecret: null }).isConfigured()).toBe(false);
  expect(createProvider({ callbackUrl: null }).isConfigured()).toBe(false);
});

test("Google authorizeUrl builds the authorize URL with openid email profile scope", () => {
  const url = new URL(createProvider().authorizeUrl("state-value"));

  expect(`${url.origin}${url.pathname}`).toBe("https://accounts.google.com/o/oauth2/v2/auth");
  expect(url.searchParams.get("client_id")).toBe("google-client-id");
  expect(url.searchParams.get("redirect_uri")).toBe(config.callbackUrl);
  expect(url.searchParams.get("response_type")).toBe("code");
  expect(url.searchParams.get("scope")).toBe("openid email profile");
  expect(url.searchParams.get("state")).toBe("state-value");
});

test("Google authorizeUrl throws when not configured", () => {
  expect(() => createProvider({ clientId: null }).authorizeUrl("state")).toThrow(
    "Google OAuth is not configured",
  );
});

test("Google exchangeCode posts the code and returns the access token", async () => {
  const fetchMock = jest.fn(async () => responseOf({ access_token: "access-token" }));
  global.fetch = fetchMock as unknown as typeof fetch;

  await expect(createProvider().exchangeCode("auth-code")).resolves.toBe("access-token");

  const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
  expect(url).toBe("https://oauth2.googleapis.com/token");
  expect(init.method).toBe("POST");
  expect(init.headers).toEqual({ "Content-Type": "application/x-www-form-urlencoded" });
  expect(new URLSearchParams(init.body as string)).toEqual(
    new URLSearchParams({
      code: "auth-code",
      client_id: "google-client-id",
      client_secret: "google-client-secret",
      redirect_uri: config.callbackUrl as string,
      grant_type: "authorization_code",
    }),
  );
});

test("Google exchangeCode throws when not configured", async () => {
  await expect(createProvider({ clientSecret: null }).exchangeCode("code")).rejects.toThrow(
    "Google OAuth is not configured",
  );
});

test("Google exchangeCode surfaces HTTP and token errors", async () => {
  global.fetch = jest.fn(async () => responseOf({}, false, 400)) as unknown as typeof fetch;
  await expect(createProvider().exchangeCode("code")).rejects.toThrow(
    "Google token exchange failed with 400",
  );

  global.fetch = jest.fn(async () =>
    responseOf({ error: "invalid_grant" }),
  ) as unknown as typeof fetch;
  await expect(createProvider().exchangeCode("code")).rejects.toThrow(
    "Google token exchange failed: invalid_grant",
  );

  global.fetch = jest.fn(async () => responseOf({})) as unknown as typeof fetch;
  await expect(createProvider().exchangeCode("code")).rejects.toThrow(
    "Google token exchange failed: missing access_token",
  );
});

test("Google getUser maps the userinfo profile", async () => {
  const fetchMock = jest.fn(async () =>
    responseOf({
      sub: "12345",
      email: "Mona.Octocat@gmail.com",
      name: "Mona Octocat",
      picture: "https://avatars.test/mona.png",
    }),
  );
  global.fetch = fetchMock as unknown as typeof fetch;

  await expect(createProvider().getUser("access-token")).resolves.toEqual({
    providerUserId: "12345",
    username: "mona-octocat",
    email: "Mona.Octocat@gmail.com",
    name: "Mona Octocat",
    imageUrl: "https://avatars.test/mona.png",
  });
  expect(fetchMock).toHaveBeenCalledWith("https://www.googleapis.com/oauth2/v3/userinfo", {
    headers: { Authorization: "Bearer access-token" },
  });
});

test("Google getUser defaults optional profile fields to null", async () => {
  global.fetch = jest.fn(async () => responseOf({ sub: "12345" })) as unknown as typeof fetch;

  await expect(createProvider().getUser("access-token")).resolves.toEqual({
    providerUserId: "12345",
    username: "user",
    email: null,
    name: null,
    imageUrl: null,
  });
});

test("Google getUser throws on failed lookup or missing sub", async () => {
  global.fetch = jest.fn(async () => responseOf({}, false, 401)) as unknown as typeof fetch;
  await expect(createProvider().getUser("access-token")).rejects.toThrow(
    "Google user lookup failed with 401",
  );

  global.fetch = jest.fn(async () => responseOf({ email: "a@b.com" })) as unknown as typeof fetch;
  await expect(createProvider().getUser("access-token")).rejects.toThrow(
    "Google user lookup failed: missing sub",
  );
});
