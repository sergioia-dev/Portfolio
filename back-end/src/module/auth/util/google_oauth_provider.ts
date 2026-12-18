import {
  type OAuthProfile,
  type OAuthProvider,
  type OAuthProviderConfig,
  oauthFetch,
} from "./oauth_provider";

const GOOGLE_AUTHORIZE_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GOOGLE_USERINFO_URL = "https://www.googleapis.com/oauth2/v3/userinfo";
const MAX_USERNAME_LENGTH = 39;

interface GoogleUserInfoResponse {
  sub: string;
  email?: string | null;
  name?: string | null;
  picture?: string | null;
}

export const usernameFromGoogleEmail = (email: string | null): string => {
  if (!email) return "user";
  const localPart = email.split("@")[0] ?? "";
  const sanitized = localPart
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const truncated = sanitized.slice(0, MAX_USERNAME_LENGTH).replace(/-+$/, "");
  return truncated || "user";
};

export default class GoogleOAuthProvider implements OAuthProvider {
  readonly name = "GOOGLE" as const;

  constructor(private readonly config: OAuthProviderConfig) {}

  isConfigured(): boolean {
    return Boolean(this.config.clientId && this.config.clientSecret && this.config.callbackUrl);
  }

  authorizeUrl(state: string): string {
    if (!this.isConfigured()) throw new Error("Google OAuth is not configured");
    const params = new URLSearchParams({
      client_id: this.config.clientId as string,
      redirect_uri: this.config.callbackUrl as string,
      response_type: "code",
      scope: "openid email profile",
      state,
    });
    return `${GOOGLE_AUTHORIZE_URL}?${params.toString()}`;
  }

  async exchangeCode(code: string): Promise<string> {
    if (!this.isConfigured()) throw new Error("Google OAuth is not configured");
    const body = new URLSearchParams({
      code,
      client_id: this.config.clientId as string,
      client_secret: this.config.clientSecret as string,
      redirect_uri: this.config.callbackUrl as string,
      grant_type: "authorization_code",
    });

    const response = await oauthFetch(GOOGLE_TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });
    if (!response.ok) throw new Error(`Google token exchange failed with ${response.status}`);
    const data = (await response.json()) as { access_token?: string; error?: string };
    if (!data.access_token) {
      throw new Error(`Google token exchange failed: ${data.error ?? "missing access_token"}`);
    }
    return data.access_token;
  }

  async getUser(accessToken: string): Promise<OAuthProfile> {
    const response = await oauthFetch(GOOGLE_USERINFO_URL, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!response.ok) throw new Error(`Google user lookup failed with ${response.status}`);
    const user = (await response.json()) as GoogleUserInfoResponse;
    if (!user.sub) throw new Error("Google user lookup failed: missing sub");
    const email = user.email ?? null;
    return {
      providerUserId: String(user.sub),
      username: usernameFromGoogleEmail(email),
      email,
      name: user.name ?? null,
      imageUrl: user.picture ?? null,
    };
  }
}
