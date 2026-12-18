import {
  type OAuthProfile,
  type OAuthProvider,
  type OAuthProviderConfig,
  oauthFetch,
} from "./oauth_provider";

const GITHUB_AUTHORIZE_URL = "https://github.com/login/oauth/authorize";
const GITHUB_TOKEN_URL = "https://github.com/login/oauth/access_token";
const GITHUB_USER_URL = "https://api.github.com/user";
const GITHUB_EMAILS_URL = "https://api.github.com/user/emails";

interface GithubUserResponse {
  id: number;
  login: string;
  name?: string | null;
  avatar_url?: string | null;
  html_url?: string | null;
  email?: string | null;
}

interface GithubEmail {
  email: string;
  primary: boolean;
  verified: boolean;
}

export default class GithubOAuthProvider implements OAuthProvider {
  readonly name = "GITHUB" as const;

  constructor(private readonly config: OAuthProviderConfig) {}

  isConfigured(): boolean {
    return Boolean(this.config.clientId && this.config.clientSecret && this.config.callbackUrl);
  }

  authorizeUrl(state: string): string {
    if (!this.isConfigured()) throw new Error("GitHub OAuth is not configured");
    const params = new URLSearchParams({
      client_id: this.config.clientId as string,
      redirect_uri: this.config.callbackUrl as string,
      scope: "user:email",
      state,
    });
    return `${GITHUB_AUTHORIZE_URL}?${params.toString()}`;
  }

  async exchangeCode(code: string): Promise<string> {
    if (!this.isConfigured()) throw new Error("GitHub OAuth is not configured");
    const body = new URLSearchParams({
      client_id: this.config.clientId as string,
      client_secret: this.config.clientSecret as string,
      code,
      redirect_uri: this.config.callbackUrl as string,
    });

    const response = await oauthFetch(GITHUB_TOKEN_URL, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });
    if (!response.ok) throw new Error(`GitHub token exchange failed with ${response.status}`);
    const data = (await response.json()) as { access_token?: string; error?: string };
    if (!data.access_token) {
      throw new Error(`GitHub token exchange failed: ${data.error ?? "missing access_token"}`);
    }
    return data.access_token;
  }

  async getUser(accessToken: string): Promise<OAuthProfile> {
    const headers = {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${accessToken}`,
    };
    const response = await oauthFetch(GITHUB_USER_URL, { headers });
    if (!response.ok) throw new Error(`GitHub user lookup failed with ${response.status}`);
    const user = (await response.json()) as GithubUserResponse;
    const email = user.email ?? (await this.fetchEmail(headers));
    return {
      providerUserId: String(user.id),
      username: user.login,
      email,
      name: user.name ?? null,
      imageUrl: user.avatar_url ?? null,
      profileUrl: user.html_url ?? null,
    };
  }

  private async fetchEmail(headers: Record<string, string>): Promise<string | null> {
    try {
      const response = await oauthFetch(GITHUB_EMAILS_URL, { headers });
      if (!response.ok) return null;
      const emails = (await response.json()) as GithubEmail[];
      return (
        emails.find((entry) => entry.primary && entry.verified)?.email ??
        emails.find((entry) => entry.verified)?.email ??
        null
      );
    } catch {
      return null;
    }
  }
}
