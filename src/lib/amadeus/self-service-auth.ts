import type { SelfServiceConfig } from "./config";
import { expectJson, fetchWithTimeout } from "./http";

interface TokenResponse {
  access_token: string;
  expires_in: number;
}

interface CachedToken {
  value: string;
  expiresAt: number;
}

const tokenCache = new Map<string, CachedToken>();

export async function getSelfServiceAccessToken(config: SelfServiceConfig): Promise<string> {
  const cached = tokenCache.get(config.baseUrl);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  const response = await fetchWithTimeout(`${config.baseUrl}/v1/security/oauth2/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: config.clientId,
      client_secret: config.clientSecret,
    }),
  });
  const token = await expectJson<TokenResponse>(response);
  const expiresIn = Math.max(60, token.expires_in - 60);
  tokenCache.set(config.baseUrl, {
    value: token.access_token,
    expiresAt: Date.now() + expiresIn * 1000,
  });
  return token.access_token;
}
