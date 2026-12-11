import webpush from "web-push";
import { prisma } from "@/server/db/prisma.js";
import { getAttentionCounts } from "./attention.js";
import { badgeCount } from "../domain/badge.js";
import { PUSH_EVENTS, buildPayload } from "../domain/messages.js";
import { isAllowedPushEndpoint } from "../domain/endpoint.js";

/** A subscription is removed after this many consecutive delivery failures. */
export const MAX_FAILURES = 5;

/** VAPID configuration (server only: the private key never reaches the client). */
export function vapidConfig() {
  const publicKey = process.env.VAPID_PUBLIC_KEY?.trim();
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim();
  const subject = process.env.VAPID_SUBJECT?.trim() || process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!publicKey || !privateKey || !subject) return null;
  return { publicKey, privateKey, subject };
}

export const isPushConfigured = () => Boolean(vapidConfig());

/** Push service "Topic" header: same topic = an undelivered push is replaced (grouping). */
const topicOf = (tag) => String(tag).replace(/[^A-Za-z0-9_-]/g, "").slice(0, 32) || "ps-admin";

/**
 * Sends one push to one subscription and records the outcome. Never throws.
 * @returns {Promise<"sent"|"removed"|"failed">}
 */
async function deliver(subscription, payload, spec, config) {
  if (!isAllowedPushEndpoint(subscription.endpoint)) {
    await prisma.pushSubscription.delete({ where: { id: subscription.id } }).catch(() => undefined);
    return "removed";
  }
  try {
    await webpush.sendNotification(
      { endpoint: subscription.endpoint, keys: { p256dh: subscription.p256dh, auth: subscription.auth } },
      JSON.stringify(payload),
      { vapidDetails: config, TTL: spec.ttl, urgency: spec.urgency, topic: topicOf(spec.tag), timeout: 10_000 }
    );
    await prisma.pushSubscription.update({ where: { id: subscription.id }, data: { lastSuccessAt: new Date(), failures: 0, lastError: null } }).catch(() => undefined);
    return "sent";
  } catch (error) {
    const status = error?.statusCode;
    // 404 / 410: the subscription expired or was revoked in the browser.
    if (status === 404 || status === 410 || subscription.failures + 1 >= MAX_FAILURES) {
      await prisma.pushSubscription.delete({ where: { id: subscription.id } }).catch(() => undefined);
      return "removed";
    }
    await prisma.pushSubscription
      .update({ where: { id: subscription.id }, data: { failures: { increment: 1 }, lastErrorAt: new Date(), lastError: status ? `HTTP ${status}` : "Réseau" } })
      .catch(() => undefined);
    return "failed";
  }
}

/**
 * Notifies every device subscribed to the event's category. No-op (and no
 * error) when VAPID is not configured or nobody is subscribed. Texts are
 * generic (features/notifications/domain/messages.js); the badge comes from real counts.
 * @param {keyof typeof PUSH_EVENTS} event
 * @param {object} [data] counts used by the generic texts (never personal data)
 * @param {{ endpoint?: string }} [options] restrict to one device (test)
 */
export async function notify(event, data = {}, { endpoint } = {}) {
  const config = vapidConfig();
  const spec = PUSH_EVENTS[event];
  if (!config || !spec) return { skipped: true, sent: 0, removed: 0, failed: 0 };
  const where = endpoint ? { endpoint } : { categories: { has: spec.category } };
  const subscriptions = await prisma.pushSubscription.findMany({ where });
  if (subscriptions.length === 0) return { skipped: false, sent: 0, removed: 0, failed: 0 };

  let badge;
  try {
    badge = badgeCount(await getAttentionCounts());
  } catch {
    badge = undefined;
  }
  const payload = buildPayload(event, data, badge);
  const results = await Promise.all(subscriptions.map((subscription) => deliver(subscription, payload, spec, config)));
  return {
    skipped: false,
    sent: results.filter((r) => r === "sent").length,
    removed: results.filter((r) => r === "removed").length,
    failed: results.filter((r) => r === "failed").length,
  };
}

/** Fire-and-forget wrapper for hooks (contact form, GitHub sync): never breaks the caller. */
export async function notifySafely(event, data) {
  try {
    return await notify(event, data);
  } catch (error) {
    console.error(`[push] ${event} failed:`, error?.message);
    return null;
  }
}
