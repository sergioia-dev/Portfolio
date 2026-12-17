import GithubOAuthProvider from "../../../src/module/auth/util/github_oauth_provider";
import type { OAuthProviderConfig } from "../../../src/module/auth/util/oauth_provider";

const config: OAuthProviderConfig = {
  clientId: "github-client-id",
  clientSecret: "github-client-secret",
  callbackUrl: "https://api.test/auth/github/callback",
};

const createProvider = (overrides: Partial<typeof config> = {}) =>
  new GithubOAuthProvider({ ...config, ...overrides });

const responseOf = (body: unknown, ok = true, status = 200) =>
  ({ ok, status, json: async () => body }) as Response;

const originalFetch = global.fetch;

afterEach(() => {
  global.fetch = originalFetch;
  jest.restoreAllMocks();
});

test("GitHub provider requires client id, secret and callback URL", () => {
  expect(createProvider().isConfigured()).toBe(true);
  expect(createProvider({ clientId: null }).isConfigured()).toBe(false);
  expect(createProvider({ clientSecret: null }).isConfigured()).toBe(false);
  expect(createProvider({ callbackUrl: null }).isConfigured()).toBe(false);
});

test("GitHub authorizeUrl builds the authorize URL with user:email scope and state", () => {
  const url = new URL(createProvider().authorizeUrl("state-value"));

  expect(`${url.origin}${url.pathname}`).toBe("https://github.com/login/oauth/authorize");
  expect(url.searchParams.get("client_id")).toBe("github-client-id");
  expect(url.searchParams.get("redirect_uri")).toBe(config.callbackUrl);
  expect(url.searchParams.get("scope")).toBe("user:email");
  expect(url.searchParams.get("state")).toBe("state-value");
});

test("GitHub authorizeUrl throws when not configured", () => {
  expect(() => createProvider({ clientId: null }).authorizeUrl("state")).toThrow(
    "GitHub OAuth is not configured",
  );
});

test("GitHub exchangeCode posts the code and returns the access token", async () => {
  const fetchMock = jest.fn(async () => responseOf({ access_token: "access-token" }));
  global.fetch = fetchMock as unknown as typeof fetch;

  await expect(createProvider().exchangeCode("auth-code")).resolves.toBe("access-token");

  const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
  expect(url).toBe("https://github.com/login/oauth/access_token");
  expect(init.method).toBe("POST");
  expect(init.headers).toEqual({
    Accept: "application/json",
    "Content-Type": "application/x-www-form-urlencoded",
  });
  expect(new URLSearchParams(init.body as string)).toEqual(
    new URLSearchParams({
      client_id: "github-client-id",
      client_secret: "github-client-secret",
      code: "auth-code",
      redirect_uri: config.callbackUrl as string,
    }),
  );
});

test("GitHub exchangeCode throws when not configured", async () => {
  await expect(createProvider({ clientSecret: null }).exchangeCode("code")).rejects.toThrow(
    "GitHub OAuth is not configured",
  );
});

test("GitHub exchangeCode surfaces HTTP and token errors", async () => {
  global.fetch = jest.fn(async () => responseOf({}, false, 500)) as unknown as typeof fetch;
  await expect(createProvider().exchangeCode("code")).rejects.toThrow(
    "GitHub token exchange failed with 500",
  );

  global.fetch = jest.fn(async () =>
    responseOf({ error: "bad_verification_code" }),
  ) as unknown as typeof fetch;
  await expect(createProvider().exchangeCode("code")).rejects.toThrow(
    "GitHub token exchange failed: bad_verification_code",
  );

  global.fetch = jest.fn(async () => responseOf({})) as unknown as typeof fetch;
  await expect(createProvider().exchangeCode("code")).rejects.toThrow(
    "GitHub token exchange failed: missing access_token",
  );
});

test("GitHub getUser maps the profile and sends the bearer token", async () => {
  const fetchMock = jest.fn(async () =>
    responseOf({
      id: 42,
      login: "octocat",
      name: "Mona Octocat",
      avatar_url: "https://avatars.test/octocat.png",
      html_url: "https://github.com/octocat",
      email: "octocat@example.com",
    }),
  );
  global.fetch = fetchMock as unknown as typeof fetch;

  await expect(createProvider().getUser("access-token")).resolves.toEqual({
    providerUserId: "42",
    username: "octocat",
    email: "octocat@example.com",
    name: "Mona Octocat",
    imageUrl: "https://avatars.test/octocat.png",
    profileUrl: "https://github.com/octocat",
  });
  expect(fetchMock).toHaveBeenCalledWith("https://api.github.com/user", {
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: "Bearer access-token",
    },
  });
});

test("GitHub getUser falls back to a primary verified email from the emails endpoint", async () => {
  const fetchMock = jest
    .fn()
    .mockResolvedValueOnce(
      responseOf({ id: 42, login: "octocat", email: null, name: null, avatar_url: null }),
    )
    .mockResolvedValueOnce(
      responseOf([
        { email: "unverified@example.com", primary: true, verified: false },
        { email: "primary@example.com", primary: true, verified: true },
      ]),
    );
  global.fetch = fetchMock as unknown as typeof fetch;

  await expect(createProvider().getUser("access-token")).resolves.toMatchObject({
    email: "primary@example.com",
    name: null,
    imageUrl: null,
    profileUrl: null,
  });
  expect(fetchMock).toHaveBeenCalledWith("https://api.github.com/user/emails", {
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: "Bearer access-token",
    },
  });
});

test("GitHub getUser uses any verified email when none is primary", async () => {
  global.fetch = jest
    .fn()
    .mockResolvedValueOnce(responseOf({ id: 42, login: "octocat", email: null }))
    .mockResolvedValueOnce(
      responseOf([
        { email: "unverified@example.com", primary: false, verified: false },
        { email: "verified@example.com", primary: false, verified: true },
      ]),
    ) as unknown as typeof fetch;

  await expect(createProvider().getUser("access-token")).resolves.toMatchObject({
    email: "verified@example.com",
  });
});

test.each([
  [
    "no verified email",
    () => responseOf([{ email: "unverified@example.com", primary: true, verified: false }]),
  ],
  ["emails endpoint failure", () => responseOf({}, false, 403)],
])("GitHub getUser returns a null email on %s", async (_label, emailsResponse) => {
  global.fetch = jest
    .fn()
    .mockResolvedValueOnce(responseOf({ id: 42, login: "octocat", email: null }))
    .mockResolvedValueOnce(emailsResponse()) as unknown as typeof fetch;

  await expect(createProvider().getUser("access-token")).resolves.toMatchObject({ email: null });
});

test("GitHub getUser returns a null email when the emails request throws", async () => {
  global.fetch = jest
    .fn()
    .mockResolvedValueOnce(responseOf({ id: 42, login: "octocat", email: null }))
    .mockRejectedValueOnce(new Error("network down")) as unknown as typeof fetch;

  await expect(createProvider().getUser("access-token")).resolves.toMatchObject({ email: null });
});

test("GitHub getUser throws on a failed user lookup", async () => {
  global.fetch = jest.fn(async () => responseOf({}, false, 401)) as unknown as typeof fetch;

  await expect(createProvider().getUser("access-token")).rejects.toThrow(
    "GitHub user lookup failed with 401",
  );
});
