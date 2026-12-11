import { prisma } from "@/server/db/prisma.js";
export { badgeCount } from "../domain/badge.js";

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
