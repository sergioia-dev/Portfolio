export type OAuthProviderName = "GITHUB" | "GOOGLE";
export type OAuthProviderKey = "github" | "google";

export interface OAuthProfile {
  providerUserId: string;
  username: string;
  email: string | null;
  name: string | null;
  imageUrl: string | null;
  profileUrl?: string | null;
}

export interface OAuthProviderConfig {
  clientId: string | null;
  clientSecret: string | null;
  callbackUrl: string | null;
}

export interface OAuthProvider {
  readonly name: OAuthProviderName;
  isConfigured(): boolean;
  authorizeUrl(state: string): string;
  exchangeCode(code: string): Promise<string>;
  getUser(accessToken: string): Promise<OAuthProfile>;
}

export interface OAuthFetchResponse {
  ok: boolean;
  status: number;
  json(): Promise<unknown>;
}

export async function oauthFetch(
  url: string,
  init?: Parameters<typeof fetch>[1],
): Promise<OAuthFetchResponse> {
  return (await fetch(url, init)) as unknown as OAuthFetchResponse;
}
