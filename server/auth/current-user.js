import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/server/db/prisma";
import { SESSION_COOKIE, isSessionRevoked, verifySessionToken } from "./session";

/** Route that clears a revoked cookie and goes back to the login (cookies cannot be changed while rendering). */
export const SESSION_END_PATH = "/admin/session-terminee";

/**
 * Current admin session: valid signature, not expired, account still present
 * and not revoked ("log out every device", password change). Cached per request.
 */
async function readSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await verifySessionToken(token);
  if (!session) return null;
  const user = await prisma.user.findUnique({ where: { id: session.id }, select: { sessionsRevokedAt: true, sessionVersion: true } });
  if (!user || isSessionRevoked(session, user)) return { ...session, revoked: true };
  return session;
}
const readSessionCached = cache(readSession);

/** @returns {Promise<{ id: string, email: string, iat: number, remember: boolean } | null>} */
export async function getSession() {
  const session = await readSessionCached();
  return session && !session.revoked ? session : null;
}

export async function requireAdmin() {
  const session = await readSessionCached();
  if (session?.revoked) redirect(SESSION_END_PATH);
  if (!session) redirect("/admin/login");
  return session;
}
