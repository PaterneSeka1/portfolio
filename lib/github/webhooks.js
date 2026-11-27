/**
 * GitHub App webhooks. Signature is checked by the route on the raw body;
 * here each delivery is processed at most once (unique delivery id), and only
 * events that change the presentation of a project are handled. Webhooks only
 * cover repositories where the App is installed: the periodic sync remains the
 * source of truth for everything else (external contributions included).
 */
import { prisma } from "../prisma";
import { normalizeRestRepo } from "./normalize.js";
import { applyLinkedChanges, upsertRepository } from "./sync.js";

export const HANDLED_EVENTS = new Set(["ping", "repository", "push", "installation", "installation_repositories", "github_app_authorization"]);

/**
 * Records the delivery; returns false when it was already processed (duplicate).
 * A delivery that failed earlier may be processed again (GitHub "Redeliver").
 */
export async function claimDelivery({ deliveryId, event, action }) {
  try {
    await prisma.webhookDelivery.create({ data: { deliveryId, event, action: action ?? null } });
    return true;
  } catch (error) {
    if (error?.code !== "P2002") throw error;
    const claimed = await prisma.webhookDelivery.updateMany({
      where: { deliveryId, status: "failed" },
      data: { status: "received", error: null },
    });
    return claimed.count === 1;
  }
}

async function finish(deliveryId, status, error = null) {
  await prisma.webhookDelivery.update({
    where: { deliveryId },
    data: { status, error: error ? String(error).slice(0, 300) : null, processedAt: new Date() },
  });
}

async function handleRepository(action, payload, cursor) {
  const fresh = normalizeRestRepo(payload.repository);
  if (!fresh) return "ignored";
  const known = await prisma.gitHubRepository.findUnique({ where: { githubId: fresh.githubId } });
  // Unknown repositories are discovered by the next sync (with contribution evidence).
  if (!known) return "ignored";
  if (action === "deleted") {
    const updated = await prisma.gitHubRepository.update({ where: { id: known.id }, data: { accessState: "deleted" } });
    await applyLinkedChanges(updated, [{ field: "accessState", before: known.accessState, after: "deleted", at: new Date().toISOString() }], new Date(), cursor);
    return "processed";
  }
  await upsertRepository(fresh, cursor);
  if (["edited", "renamed", "transferred", "publicized"].includes(action)) {
    await prisma.gitHubRepository.update({ where: { id: known.id }, data: { needsEnrich: true } });
  }
  return "processed";
}

/** @returns {Promise<{ status: "processed"|"ignored"|"duplicate", revalidate: boolean }>} */
export async function processWebhook({ deliveryId, event, payload }) {
  const action = typeof payload?.action === "string" ? payload.action : null;
  if (!(await claimDelivery({ deliveryId, event, action }))) return { status: "duplicate", revalidate: false };
  const cursor = { counters: {}, errors: [] };
  try {
    let status = "ignored";
    if (event === "repository") status = await handleRepository(action, payload, cursor);
    else if (event === "push") {
      const repoId = payload?.repository?.id;
      const branch = payload?.repository?.default_branch;
      if (repoId && payload?.ref === `refs/heads/${branch}`) {
        // README or manifests may have changed: refreshed by the next sync, never on every commit.
        const updated = await prisma.gitHubRepository.updateMany({ where: { githubId: String(repoId) }, data: { needsEnrich: true } });
        status = updated.count ? "processed" : "ignored";
      }
    } else if (event === "github_app_authorization" && action === "revoked") {
      const senderId = payload?.sender?.id;
      if (senderId) {
        await prisma.gitHubAccount.updateMany({
          where: { githubId: String(senderId) },
          data: { status: "revoked", accessTokenEnc: null, refreshTokenEnc: null, tokenExpiresAt: null, refreshExpiresAt: null, lastError: "Autorisation révoquée depuis GitHub." },
        });
        status = "processed";
      }
    } else if (event === "installation_repositories" || event === "installation") {
      // Newly authorised repositories are read by the next sync.
      await prisma.gitHubRepository.updateMany({
        where: { githubId: { in: [...(payload?.repositories_added ?? []), ...(payload?.repositories ?? [])].map((r) => String(r.id)) } },
        data: { needsEnrich: true },
      });
      status = "processed";
    }
    await finish(deliveryId, status);
    return { status, revalidate: Boolean(cursor.revalidate) };
  } catch (error) {
    console.error("[github-webhook] processing failed:", event, error?.message);
    await finish(deliveryId, "failed", error?.message ?? "Erreur inconnue").catch(() => null);
    throw error;
  }
}
