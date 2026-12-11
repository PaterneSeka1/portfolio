/**
 * Connected GitHub accounts: token storage (encrypted), refresh, revocation.
 * Server only. Tokens never leave this module in clear text except to call GitHub.
 */
import { prisma } from "@/server/db/prisma";
import { decryptSecret, encryptSecret, parseKeyRing, secretKeyId } from "@/server/security/crypto.js";
import { AuthError, createGitHubClient } from "./client.js";
import { getOAuthConfig, refreshAccessToken, revokeGrant } from "./oauth.js";

const REFRESH_MARGIN_MS = 5 * 60 * 1000;

/** Public-safe projection of an account (no token, ever). */
export const ACCOUNT_SAFE_SELECT = {
  id: true,
  githubId: true,
  login: true,
  name: true,
  avatarUrl: true,
  authType: true,
  status: true,
  tokenExpiresAt: true,
  refreshExpiresAt: true,
  permissions: true,
  organizations: true,
  isPrimary: true,
  lastSyncAt: true,
  lastError: true,
  createdAt: true,
};

export function listAccounts() {
  return prisma.gitHubAccount.findMany({ orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }], select: ACCOUNT_SAFE_SELECT });
}

/** Creates or updates the account identified by its stable GitHub id. */
export async function saveAccountTokens({ identity, authType, tokens, permissions = null }) {
  const ring = parseKeyRing();
  const data = {
    login: identity.login,
    name: identity.name,
    avatarUrl: identity.avatarUrl,
    authType,
    status: "active",
    accessTokenEnc: encryptSecret(tokens.accessToken, ring),
    refreshTokenEnc: tokens.refreshToken ? encryptSecret(tokens.refreshToken, ring) : null,
    tokenExpiresAt: tokens.expiresAt ?? null,
    refreshExpiresAt: tokens.refreshExpiresAt ?? null,
    organizations: identity.organizations ?? [],
    permissions,
    lastError: null,
  };
  return prisma.$transaction(async (tx) => {
    const hasPrimary = (await tx.gitHubAccount.count({ where: { isPrimary: true, NOT: { githubId: identity.githubId } } })) > 0;
    return tx.gitHubAccount.upsert({
      where: { githubId: identity.githubId },
      update: data,
      create: { githubId: identity.githubId, ...data, isPrimary: !hasPrimary },
      select: ACCOUNT_SAFE_SELECT,
    });
  });
}

/**
 * Returns a usable access token, refreshing an expiring GitHub App user token.
 * Marks the account "expired" when it cannot be refreshed.
 */
export async function getAccessToken(accountId, { fetchImpl } = {}) {
  const account = await prisma.gitHubAccount.findUnique({ where: { id: accountId } });
  if (!account || account.status === "revoked" || !account.accessTokenEnc) throw new AuthError("Compte GitHub déconnecté.");
  const ring = parseKeyRing();
  const expiresSoon = account.tokenExpiresAt && account.tokenExpiresAt.getTime() - Date.now() < REFRESH_MARGIN_MS;
  if (!expiresSoon) return decryptSecret(account.accessTokenEnc, ring);

  const refreshToken = account.refreshTokenEnc ? decryptSecret(account.refreshTokenEnc, ring) : null;
  const refreshable = refreshToken && (!account.refreshExpiresAt || account.refreshExpiresAt.getTime() > Date.now());
  if (!refreshable || !getOAuthConfig().configured) {
    await markAccountError(accountId, "expired", "Le jeton GitHub a expiré : reconnectez le compte.");
    throw new AuthError("Le jeton GitHub a expiré : reconnectez le compte.");
  }
  try {
    const tokens = await refreshAccessToken(refreshToken, getOAuthConfig(), fetchImpl);
    await prisma.gitHubAccount.update({
      where: { id: accountId },
      data: {
        accessTokenEnc: encryptSecret(tokens.accessToken, ring),
        refreshTokenEnc: tokens.refreshToken ? encryptSecret(tokens.refreshToken, ring) : account.refreshTokenEnc,
        tokenExpiresAt: tokens.expiresAt,
        refreshExpiresAt: tokens.refreshExpiresAt ?? account.refreshExpiresAt,
        status: "active",
        lastError: null,
      },
    });
    return tokens.accessToken;
  } catch (error) {
    // Refresh tokens are single use: a failure here means the user must reconnect.
    console.error("[github] token refresh failed:", error?.code ?? error?.name ?? "unknown");
    await markAccountError(accountId, "expired", "Le renouvellement du jeton GitHub a échoué : reconnectez le compte.");
    throw new AuthError("Le renouvellement du jeton GitHub a échoué : reconnectez le compte.");
  }
}

export async function clientForAccount(accountId, options = {}) {
  const token = await getAccessToken(accountId, options);
  return createGitHubClient({ token, fetch: options.fetchImpl ?? globalThis.fetch, sleep: options.sleep });
}

export function markAccountError(accountId, status, message) {
  return prisma.gitHubAccount.update({ where: { id: accountId }, data: { status, lastError: message?.slice(0, 300) ?? null } }).catch(() => null);
}

/** Deletes the stored tokens and revokes the grant on GitHub when possible. Synced data is kept. */
export async function revokeAccount(accountId) {
  const account = await prisma.gitHubAccount.findUnique({ where: { id: accountId } });
  if (!account) return { revokedOnGitHub: false };
  let revokedOnGitHub = false;
  if (account.authType === "app_user" && account.accessTokenEnc) {
    try {
      revokedOnGitHub = await revokeGrant(decryptSecret(account.accessTokenEnc));
    } catch {
      revokedOnGitHub = false;
    }
  }
  await prisma.gitHubAccount.update({
    where: { id: accountId },
    data: { status: "revoked", accessTokenEnc: null, refreshTokenEnc: null, tokenExpiresAt: null, refreshExpiresAt: null, lastError: null },
  });
  return { revokedOnGitHub };
}

/** Re-encrypts every token with the current (first) key of the ring. */
export async function reencryptTokens() {
  const ring = parseKeyRing();
  const current = ring[0]?.id;
  if (!current) throw new Error("Aucune clé de chiffrement configurée.");
  const accounts = await prisma.gitHubAccount.findMany({ where: { accessTokenEnc: { not: null } } });
  let updated = 0;
  for (const account of accounts) {
    const needs = [account.accessTokenEnc, account.refreshTokenEnc].some((value) => value && secretKeyId(value) !== current);
    if (!needs) continue;
    await prisma.gitHubAccount.update({
      where: { id: account.id },
      data: {
        accessTokenEnc: encryptSecret(decryptSecret(account.accessTokenEnc, ring), ring),
        refreshTokenEnc: account.refreshTokenEnc ? encryptSecret(decryptSecret(account.refreshTokenEnc, ring), ring) : null,
      },
    });
    updated += 1;
  }
  return { updated, total: accounts.length };
}
