import type { Request, RequestHandler, Response } from "express";
import OAuthController from "../../../src/module/auth/controller/oauth.controller";
import type AuthService from "../../../src/module/auth/service/auth.service";
import type { OAuthProvider, OAuthProviderKey } from "../../../src/module/auth/util/oauth_provider";

const profile = {
  providerUserId: "42",
  username: "octocat",
  email: "octocat@example.com",
  name: "Mona Octocat",
  imageUrl: "https://avatars.test/octocat.png",
};

const session = {
  user: { id: "user-id", username: "octocat", email: "octocat@example.com", role: "VISITOR" },
  accessToken: "access-token",
  refreshToken: "refresh-token",
  permissions: ["READ_BLOGS"],
};

const createResponse = () => {
  const response = {
    status: jest.fn(),
    json: jest.fn(),
    cookie: jest.fn(),
    clearCookie: jest.fn(),
    redirect: jest.fn(),
  };
  response.status.mockReturnValue(response);
  return response;
};

const call = async (
  handler: RequestHandler,
  request: Record<string, unknown>,
  response: ReturnType<typeof createResponse>,
) => {
  await handler(request as unknown as Request, response as unknown as Response, jest.fn());
};

type FakeProvider = {
  name: "GITHUB" | "GOOGLE";
  isConfigured: jest.Mock<boolean, []>;
  authorizeUrl: jest.Mock<string, [string]>;
  exchangeCode: jest.Mock<Promise<string>, [string]>;
  getUser: jest.Mock<Promise<typeof profile>, [string]>;
};

const createProvider = (
  name: "GITHUB" | "GOOGLE",
  overrides: Partial<OAuthProvider> = {},
): FakeProvider => ({
  name,
  isConfigured: jest.fn<boolean, []>(() => true),
  authorizeUrl: jest.fn<string, [string]>(
    (state) => `https://provider.test/${name}?state=${state}`,
  ),
  exchangeCode: jest.fn<Promise<string>, [string]>(async () => "access-token"),
  getUser: jest.fn<Promise<typeof profile>, [string]>(async () => profile),
  ...(overrides as Partial<FakeProvider>),
});

const buildController = (
  overrides: {
    github?: Record<string, unknown>;
    google?: Record<string, unknown>;
    frontendUrl?: string;
  } = {},
) => {
  const service = { loginWithProvider: jest.fn(async () => session) };
  const github = createProvider("GITHUB", overrides.github as Partial<OAuthProvider>);
  const google = createProvider("GOOGLE", overrides.google as Partial<OAuthProvider>);
  const controller = new OAuthController(
    service as unknown as AuthService,
    { github, google } as unknown as Record<OAuthProviderKey, OAuthProvider>,
    overrides.frontendUrl ?? "https://frontend.test",
  );
  return { controller, service, github, google };
};

test("providers reports each provider's configuration state", async () => {
  const { controller, github, google } = buildController();
  github.isConfigured.mockReturnValue(true);
  google.isConfigured.mockReturnValue(false);
  const response = createResponse();

  await call(controller.providers, {}, response);

  expect(response.status).toHaveBeenCalledWith(200);
  expect(response.json).toHaveBeenCalledWith({ github: true, google: false });
});

test.each(["github", "google"] as const)(
  "authorize returns 503 OAUTH_UNAVAILABLE when %s is not configured",
  async (key) => {
    const { controller, github, google } = buildController();
    (key === "github" ? github : google).isConfigured.mockReturnValue(false);
    const response = createResponse();

    await call(controller.authorize(key), {}, response);

    expect(response.status).toHaveBeenCalledWith(503);
    expect(response.json).toHaveBeenCalledWith({
      code: "OAUTH_UNAVAILABLE",
      message: "OAuth login is unavailable",
    });
    expect(response.cookie).not.toHaveBeenCalled();
    expect(response.redirect).not.toHaveBeenCalled();
  },
);

test.each(["github", "google"] as const)(
  "authorize sets a state cookie and redirects to the %s authorize URL",
  async (key) => {
    const { controller, github, google } = buildController();
    const provider = key === "github" ? github : google;
    const response = createResponse();

    await call(controller.authorize(key), {}, response);

    expect(response.cookie).toHaveBeenCalledTimes(1);
    const [cookieName, state, options] = response.cookie.mock.calls[0];
    expect(cookieName).toBe(`${key}OAuthState`);
    expect(state).toMatch(/^[0-9a-f]{64}$/);
    expect(options).toEqual({
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: `/auth/${key}`,
      maxAge: 600000,
    });
    expect(provider.authorizeUrl).toHaveBeenCalledWith(state);
    expect(response.redirect).toHaveBeenCalledWith(
      302,
      `https://provider.test/${provider.name}?state=${state}`,
    );
  },
);

test.each(["github", "google"] as const)(
  "callback with a valid code and state issues the session cookies and redirects to profile",
  async (key) => {
    const { controller, service, github, google } = buildController();
    const provider = key === "github" ? github : google;
    const response = createResponse();

    await call(
      controller.callback(key),
      {
        query: { code: "auth-code", state: "state-value" },
        cookies: { [`${key}OAuthState`]: "state-value" },
      },
      response,
    );

    expect(response.clearCookie).toHaveBeenCalledWith(`${key}OAuthState`, { path: `/auth/${key}` });
    expect(provider.exchangeCode).toHaveBeenCalledWith("auth-code");
    expect(provider.getUser).toHaveBeenCalledWith("access-token");
    expect(service.loginWithProvider).toHaveBeenCalledWith(provider.name, profile);
    expect(response.cookie).toHaveBeenCalledWith("accessToken", "access-token", {
      httpOnly: true,
      secure: true,
      sameSite: "strict",
      path: "/",
    });
    expect(response.cookie).toHaveBeenCalledWith("refreshToken", "refresh-token", {
      httpOnly: true,
      secure: true,
      sameSite: "strict",
      path: "/",
    });
    expect(response.cookie).toHaveBeenCalledWith("permissions", "READ_BLOGS", {
      httpOnly: false,
      secure: true,
      sameSite: "strict",
      path: "/",
    });
    expect(response.cookie).toHaveBeenCalledWith("username", "octocat", {
      httpOnly: false,
      secure: true,
      sameSite: "strict",
      path: "/",
    });
    expect(response.redirect).toHaveBeenCalledWith(302, "https://frontend.test/profile");
  },
);

test("callback strips trailing slashes from the frontend URL", async () => {
  const { controller } = buildController({ frontendUrl: "https://frontend.test/" });
  const response = createResponse();

  await call(
    controller.callback("github"),
    {
      query: { code: "auth-code", state: "state-value" },
      cookies: { githubOAuthState: "state-value" },
    },
    response,
  );

  expect(response.redirect).toHaveBeenCalledWith(302, "https://frontend.test/profile");
});

test.each([
  [
    "state mismatch",
    { query: { code: "auth-code", state: "other" }, cookies: { githubOAuthState: "state-value" } },
  ],
  ["missing state", { query: { code: "auth-code" }, cookies: { githubOAuthState: "state-value" } }],
  [
    "missing stored state cookie",
    { query: { code: "auth-code", state: "state-value" }, cookies: {} },
  ],
  [
    "missing code",
    { query: { state: "state-value" }, cookies: { githubOAuthState: "state-value" } },
  ],
  [
    "non-string state",
    { query: { code: "auth-code", state: [1, 2] }, cookies: { githubOAuthState: "state-value" } },
  ],
])("callback redirects to the login error page on %s", async (_label, request) => {
  const { controller, github, service } = buildController();
  const response = createResponse();

  await call(controller.callback("github"), request, response);

  expect(github.exchangeCode).not.toHaveBeenCalled();
  expect(service.loginWithProvider).not.toHaveBeenCalled();
  expect(response.cookie).not.toHaveBeenCalled();
  expect(response.clearCookie).toHaveBeenCalledWith("githubOAuthState", { path: "/auth/github" });
  expect(response.redirect).toHaveBeenCalledWith(302, "https://frontend.test/login?error=oauth");
});

test("callback uses the first value when query params repeat", async () => {
  const { controller, service } = buildController();
  const response = createResponse();

  await call(
    controller.callback("github"),
    {
      query: { code: ["auth-code", "second-code"], state: ["state-value", "second-state"] },
      cookies: { githubOAuthState: "state-value" },
    },
    response,
  );

  expect(service.loginWithProvider).toHaveBeenCalled();
  expect(response.redirect).toHaveBeenCalledWith(302, "https://frontend.test/profile");
});

test("callback redirects to the login error page when the provider is not configured", async () => {
  const { controller, github } = buildController();
  github.isConfigured.mockReturnValue(false);
  const response = createResponse();

  await call(
    controller.callback("github"),
    {
      query: { code: "auth-code", state: "state-value" },
      cookies: { githubOAuthState: "state-value" },
    },
    response,
  );

  expect(github.exchangeCode).not.toHaveBeenCalled();
  expect(response.redirect).toHaveBeenCalledWith(302, "https://frontend.test/login?error=oauth");
});

test.each(["exchange", "profile", "login"] as const)(
  "callback redirects to the login error page when the %s step fails",
  async (step) => {
    const overrides: Record<string, unknown> = {};
    if (step === "exchange") {
      overrides.exchangeCode = jest.fn(async () => {
        throw new Error("bad code");
      });
    }
    if (step === "profile") {
      overrides.getUser = jest.fn(async () => {
        throw new Error("bad profile");
      });
    }
    const { controller, service } = buildController({ github: overrides });
    if (step === "login") {
      service.loginWithProvider.mockRejectedValue(new Error("db down"));
    }
    const response = createResponse();
    const consoleError = jest.spyOn(console, "error").mockImplementation(() => undefined);

    try {
      await call(
        controller.callback("github"),
        {
          query: { code: "auth-code", state: "state-value" },
          cookies: { githubOAuthState: "state-value" },
        },
        response,
      );

      expect(response.cookie).not.toHaveBeenCalled();
      expect(response.redirect).toHaveBeenCalledWith(
        302,
        "https://frontend.test/login?error=oauth",
      );
      expect(consoleError).toHaveBeenCalled();
    } finally {
      consoleError.mockRestore();
    }
  },
);
