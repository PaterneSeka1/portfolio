import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "portfolio_session";

/**
 * Session lengths. "Rester connecté" (remember) keeps the installed app
 * usable for a month; otherwise the session ends after 12 hours. Every
 * session can be revoked server side (User.sessionsRevokedAt).
 */
export const SESSION_SHORT_MAX_AGE = 60 * 60 * 12;
export const SESSION_LONG_MAX_AGE = 60 * 60 * 24 * 30;
/** Kept for compatibility with older imports. */
export const SESSION_MAX_AGE = SESSION_SHORT_MAX_AGE;

export function sessionMaxAge(remember) {
  return remember ? SESSION_LONG_MAX_AGE : SESSION_SHORT_MAX_AGE;
}

function getSecretKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET n'est pas défini.");
  return new TextEncoder().encode(secret);
}

export async function createSessionToken(user, { remember = false } = {}) {
  // `sv`: session version of the account when the token was issued (audit S13).
  return new SignJWT({ email: user.email, rem: remember ? 1 : 0, sv: Number(user.sessionVersion ?? 0) })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${sessionMaxAge(remember)}s`)
    .sign(getSecretKey());
}

/** Signature and expiry only (Edge-safe, used by proxy.js). Revocation is checked by getSession. */
export async function verifySessionToken(token) {
  try {
    const { payload } = await jwtVerify(token, getSecretKey(), { algorithms: ["HS256"] });
    if (!payload.sub) return null;
    return {
      id: payload.sub,
      email: payload.email,
      iat: payload.iat ?? 0,
      remember: payload.rem === 1,
      version: typeof payload.sv === "number" ? payload.sv : null,
    };
  } catch {
    return null;
  }
}

/**
 * Pure revocation rule: a token issued (seconds) before the revocation instant
 * (truncated to the second) is refused. A token issued in the same second as
 * the revocation is accepted, so the session re-issued right after a password
 * change stays valid.
 */
export function isRevoked(iat, revokedAt) {
  if (!revokedAt) return false;
  const revokedSec = Math.floor(new Date(revokedAt).getTime() / 1000);
  return Number(iat) < revokedSec;
}

/**
 * Revocation rule (audit S13): each revocation increments the account's
 * `sessionVersion`; a token must carry the current version. Two tokens issued
 * in the same second differ by their version, so the old one is refused and
 * the one re-issued after a password change is accepted. Tokens issued before
 * versions existed (no `sv`) fall back to the timestamp rule and must also
 * match version 0.
 * @param {{ iat: number, version: number | null }} session
 * @param {{ sessionVersion?: number, sessionsRevokedAt?: Date | string | null }} user
 */
export function isSessionRevoked(session, user) {
  const current = Number(user?.sessionVersion ?? 0);
  if (session?.version === null || session?.version === undefined) {
    return current !== 0 || isRevoked(session?.iat ?? 0, user?.sessionsRevokedAt);
  }
  return session.version !== current;
}
