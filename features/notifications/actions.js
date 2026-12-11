"use server";

import { requireAdmin } from "@/server/auth/current-user";
import { prisma } from "@/server/db/prisma";
import { cleanCategories, cleanLabel, parseSubscription, PUSH_CATEGORIES } from "./domain/endpoint";
import { isPushConfigured, notify } from "./server/send";

/**
 * Web Push subscriptions of the PS Admin devices. Every action requires the
 * admin session; a subscription is never an identity (the session stays the
 * JWT cookie). Errors stay generic.
 */

export async function subscribePushAction(subscription, { categories = PUSH_CATEGORIES, label } = {}) {
  const session = await requireAdmin();
  if (!isPushConfigured()) return { error: "Les notifications ne sont pas configurées sur le serveur (clés VAPID)." };
  const parsed = parseSubscription(subscription);
  if (parsed.error) return { error: parsed.error };
  const chosen = cleanCategories(categories);
  const data = { p256dh: parsed.p256dh, auth: parsed.auth, categories: chosen, label: cleanLabel(label), userId: session.id, failures: 0, lastError: null };
  // Re-subscribing the same browser (reinstall, renewed keys) updates its row.
  await prisma.pushSubscription.upsert({ where: { endpoint: parsed.endpoint }, create: { endpoint: parsed.endpoint, ...data }, update: data });
  return { success: true, categories: chosen };
}

export async function updatePushCategoriesAction(endpoint, categories) {
  await requireAdmin();
  const chosen = cleanCategories(categories);
  const updated = await prisma.pushSubscription.updateMany({ where: { endpoint: String(endpoint) }, data: { categories: chosen } });
  if (!updated.count) return { error: "Cet appareil n'est plus abonné : réactivez les notifications." };
  return { success: true, categories: chosen };
}

export async function unsubscribePushAction(endpoint) {
  await requireAdmin();
  await prisma.pushSubscription.deleteMany({ where: { endpoint: String(endpoint) } });
  return { success: true };
}

export async function revokePushDeviceAction(id) {
  await requireAdmin();
  await prisma.pushSubscription.deleteMany({ where: { id: String(id) } });
  return { success: true };
}

/** Test requested by the admin from this device only (never sent to the other devices). */
export async function sendTestPushAction(endpoint) {
  await requireAdmin();
  const exists = await prisma.pushSubscription.count({ where: { endpoint: String(endpoint) } });
  if (!exists) return { error: "Cet appareil n'est pas abonné." };
  const result = await notify("test", {}, { endpoint: String(endpoint) });
  if (result.skipped) return { error: "Les notifications ne sont pas configurées sur le serveur." };
  if (result.sent) return { success: true };
  if (result.removed) return { error: "L'abonnement de cet appareil a expiré : réactivez les notifications." };
  return { error: "Le service de notification n'a pas accepté l'envoi. Réessayez plus tard." };
}

/** State of this device's subscription (re-sync at each opening). */
export async function getPushDeviceAction(endpoint) {
  await requireAdmin();
  const row = await prisma.pushSubscription.findUnique({ where: { endpoint: String(endpoint) }, select: { id: true, categories: true } });
  return row ? { subscribed: true, id: row.id, categories: row.categories } : { subscribed: false };
}
