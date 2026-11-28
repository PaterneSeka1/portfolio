import { prisma } from "../prisma";

/**
 * Items waiting for the admin, from real data only: unread messages and
 * GitHub projects detected but not reviewed yet (states "new" and "candidate",
 * the same definition as the dashboard). Used for the bottom navigation, the
 * app icon badge and the push notification badge.
 */
export async function getAttentionCounts() {
  const [unread, detected] = await Promise.all([
    prisma.contactMessage.count({ where: { status: "new" } }),
    prisma.projectDiscovery.count({ where: { state: { in: ["new", "candidate"] } } }),
  ]);
  return { unread, detected };
}

/** App badge value: never negative, never invented. */
export function badgeCount({ unread = 0, detected = 0 } = {}) {
  const total = Math.max(0, Number(unread) || 0) + Math.max(0, Number(detected) || 0);
  return Math.min(total, 999);
}
