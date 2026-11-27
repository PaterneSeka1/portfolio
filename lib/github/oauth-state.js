/**
 * OAuth state + PKCE verifier kept in a short-lived, signed, httpOnly cookie
 * bound to the admin session (CSRF protection of the callback).
 */
import { SignJWT, jwtVerify } from "jose";

export const OAUTH_COOKIE = "gh_oauth";
export const OAUTH_COOKIE_PATH = "/api/github/oauth";
const TTL_SECONDS = 600;

function key() {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET n'est pas défini.");
  return new TextEncoder().encode(`github-oauth:${secret}`);
}

export async function sealOAuthState({ state, verifier, adminId }) {
  return new SignJWT({ state, verifier })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(adminId))
    .setIssuedAt()
    .setExpirationTime(`${TTL_SECONDS}s`)
    .sign(key());
}

/** @returns {Promise<{ state: string, verifier: string, adminId: string } | null>} */
export async function openOAuthState(token) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key());
    if (typeof payload.state !== "string" || typeof payload.verifier !== "string") return null;
    return { state: payload.state, verifier: payload.verifier, adminId: String(payload.sub) };
  } catch {
    return null;
  }
}

export const oauthCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: OAUTH_COOKIE_PATH,
  maxAge: TTL_SECONDS,
};
