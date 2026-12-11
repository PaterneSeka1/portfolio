/**
 * GitHub App user authorisation (OAuth web flow + PKCE + state).
 * The connection is an external integration: it never signs anyone into the
 * admin, which keeps its own session (server/auth).
 */
import { SITE_URL } from "@/shared/seo/site-url";

const OAUTH_BASE = (process.env.GITHUB_OAUTH_BASE_URL || "https://github.com").replace(/\/$/, "");

export function getOAuthConfig() {
  const clientId = process.env.GITHUB_APP_CLIENT_ID?.trim();
  const clientSecret = process.env.GITHUB_APP_CLIENT_SECRET?.trim();
  const redirectUri = (process.env.GITHUB_OAUTH_REDIRECT_URI || `${SITE_URL}/api/github/oauth/callback`).trim();
  return {
    clientId,
    clientSecret,
    redirectUri,
    appSlug: process.env.GITHUB_APP_SLUG?.trim() || null,
    webhookSecret: process.env.GITHUB_WEBHOOK_SECRET || null,
    configured: Boolean(clientId && clientSecret),
  };
}

export function buildAuthorizeUrl({ clientId, redirectUri, state, codeChallenge }) {
  const url = new URL(`${OAUTH_BASE}/login/oauth/authorize`);
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("state", state);
  url.searchParams.set("code_challenge", codeChallenge);
  url.searchParams.set("code_challenge_method", "S256");
  url.searchParams.set("allow_signup", "false");
  return url.toString();
}

/** Link to choose the repositories / organisations the GitHub App may read. */
export function installationUrl(appSlug) {
  return appSlug ? `${OAUTH_BASE}/apps/${encodeURIComponent(appSlug)}/installations/new` : null;
}

async function tokenRequest(params, fetchImpl = fetch) {
  const response = await fetchImpl(`${OAUTH_BASE}/login/oauth/access_token`, {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json", "User-Agent": "portfolio-github-sync" },
    body: JSON.stringify(params),
    cache: "no-store",
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.error || !data.access_token) {
    // GitHub error codes are safe to show (no token inside).
    const code = typeof data.error === "string" ? data.error : `http_${response.status}`;
    const error = new Error(`Autorisation GitHub refusée (${code}).`);
    error.code = code;
    throw error;
  }
  return normalizeTokenResponse(data);
}

export function normalizeTokenResponse(data, now = Date.now()) {
  const seconds = (value) => (Number.isFinite(Number(value)) && Number(value) > 0 ? Number(value) : null);
  const expiresIn = seconds(data.expires_in);
  const refreshIn = seconds(data.refresh_token_expires_in);
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token ?? null,
    expiresAt: expiresIn ? new Date(now + expiresIn * 1000) : null,
    refreshExpiresAt: refreshIn ? new Date(now + refreshIn * 1000) : null,
    scope: data.scope ?? null,
  };
}

export function exchangeCode({ code, codeVerifier }, config = getOAuthConfig(), fetchImpl) {
  return tokenRequest(
    { client_id: config.clientId, client_secret: config.clientSecret, code, redirect_uri: config.redirectUri, code_verifier: codeVerifier },
    fetchImpl
  );
}

export function refreshAccessToken(refreshToken, config = getOAuthConfig(), fetchImpl) {
  return tokenRequest(
    { client_id: config.clientId, client_secret: config.clientSecret, grant_type: "refresh_token", refresh_token: refreshToken },
    fetchImpl
  );
}

/** Revokes the authorisation on GitHub (best effort: the local tokens are deleted anyway). */
export async function revokeGrant(accessToken, config = getOAuthConfig(), fetchImpl = fetch) {
  if (!config.configured || !accessToken) return false;
  const apiBase = (process.env.GITHUB_API_BASE_URL || "https://api.github.com").replace(/\/$/, "");
  const basic = Buffer.from(`${config.clientId}:${config.clientSecret}`).toString("base64");
  try {
    const response = await fetchImpl(`${apiBase}/applications/${encodeURIComponent(config.clientId)}/grant`, {
      method: "DELETE",
      headers: { Authorization: `Basic ${basic}`, Accept: "application/vnd.github+json", "Content-Type": "application/json", "User-Agent": "portfolio-github-sync" },
      body: JSON.stringify({ access_token: accessToken }),
    });
    return response.status === 204;
  } catch {
    return false;
  }
}
