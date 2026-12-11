/**
 * Fixed-window counters shared by every server instance (PostgreSQL), used for
 * the login throttle and the contact form (audit S12, S13). One atomic upsert
 * per hit: concurrent requests on several instances count together.
 */
import { prisma } from "@/server/db/prisma";

/**
 * Counts one hit and returns the count of the current window.
 * @returns {Promise<{ count: number, resetAt: Date }>}
 */
export async function hit(key, windowMs, db = prisma) {
  const rows = await db.$queryRaw`
    INSERT INTO "RateLimitBucket" ("key", "count", "resetAt")
    VALUES (${key}, 1, NOW() + (${windowMs}::int * INTERVAL '1 millisecond'))
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimitBucket"."resetAt" <= NOW() THEN 1 ELSE "RateLimitBucket"."count" + 1 END,
      "resetAt" = CASE WHEN "RateLimitBucket"."resetAt" <= NOW() THEN EXCLUDED."resetAt" ELSE "RateLimitBucket"."resetAt" END
    RETURNING "count", "resetAt"`;
  return { count: Number(rows[0].count), resetAt: new Date(rows[0].resetAt) };
}

/** Current count without counting a hit (0 when the window is over). */
export async function peek(key, db = prisma) {
  const row = await db.rateLimitBucket.findUnique({ where: { key } });
  if (!row || row.resetAt <= new Date()) return { count: 0, resetAt: null };
  return { count: row.count, resetAt: row.resetAt };
}

export async function clear(key, db = prisma) {
  await db.rateLimitBucket.deleteMany({ where: { key } });
}

/** Seconds until the window of `state` ends. */
export const secondsLeft = (state, now = Date.now()) => (state?.resetAt ? Math.max(1, Math.ceil((state.resetAt.getTime() - now) / 1000)) : 0);

/** Old windows are removed opportunistically (no cron needed). */
export async function pruneExpired(db = prisma) {
  await db.rateLimitBucket.deleteMany({ where: { resetAt: { lt: new Date(Date.now() - 3600_000) } } });
}
