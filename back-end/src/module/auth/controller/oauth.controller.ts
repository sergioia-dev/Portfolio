import { randomBytes } from "node:crypto";
import type { CookieOptions, Request, RequestHandler } from "express";
import type AuthService from "../service/auth.service";
import type { OAuthProvider, OAuthProviderKey } from "../util/oauth_provider";
import { setSessionCookies } from "./auth.controller";

export const OAUTH_STATE_MAX_AGE_MS = 10 * 60 * 1000;
export const oauthStateCookieName = (key: OAuthProviderKey): string => `${key}OAuthState`;
export const oauthStateCookieOptions = (key: OAuthProviderKey): CookieOptions => ({
  httpOnly: true,
  secure: true,
  sameSite: "lax",
  path: `/auth/${key}`,
  maxAge: OAUTH_STATE_MAX_AGE_MS,
});

const readQueryString = (request: Request, name: string): string | null => {
  const value = request.query[name];
  if (Array.isArray(value)) return typeof value[0] === "string" ? value[0] : null;
  return typeof value === "string" ? value : null;
};

const readCookie = (request: Request, name: string): string | null =>
  ((request.cookies as Record<string, string> | undefined)?.[name] as string | undefined) ?? null;

export default class OAuthController {
  private readonly frontendUrl: string;

  constructor(
    private readonly service: AuthService,
    private readonly oauthProviders: Record<OAuthProviderKey, OAuthProvider>,
    frontendUrl: string,
  ) {
    this.frontendUrl = frontendUrl.replace(/\/+$/, "");
  }

  providers: RequestHandler = (_request, response) => {
    response.status(200).json({
      github: this.oauthProviders.github.isConfigured(),
      google: this.oauthProviders.google.isConfigured(),
    });
  };

  authorize = (key: OAuthProviderKey): RequestHandler => {
    const provider = this.oauthProviders[key];
    return (_request, response) => {
      if (!provider.isConfigured()) {
        response.status(503).json({
          code: "OAUTH_UNAVAILABLE",
          message: "OAuth login is unavailable",
        });
        return;
      }

      const state = randomBytes(32).toString("hex");
      response.cookie(oauthStateCookieName(key), state, oauthStateCookieOptions(key));
      response.redirect(302, provider.authorizeUrl(state));
    };
  };

  callback = (key: OAuthProviderKey): RequestHandler => {
    const provider = this.oauthProviders[key];
    const cookieName = oauthStateCookieName(key);
    return async (request, response) => {
      const redirectError = (): void => {
        response.redirect(302, `${this.frontendUrl}/login?error=oauth`);
      };
      const code = readQueryString(request, "code");
      const state = readQueryString(request, "state");
      const storedState = readCookie(request, cookieName);
      response.clearCookie(cookieName, { path: `/auth/${key}` });

      if (!provider.isConfigured() || !code || !state || !storedState || state !== storedState) {
        redirectError();
        return;
      }

      try {
        const accessToken = await provider.exchangeCode(code);
        const profile = await provider.getUser(accessToken);
        const session = await this.service.loginWithProvider(provider.name, profile);
        setSessionCookies(response, session);
        response.redirect(302, `${this.frontendUrl}/profile`);
      } catch (error) {
        console.error("!!! Error oauth callback :\n", error);
        redirectError();
      }
    };
  };
}
