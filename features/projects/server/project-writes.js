/**
 * Editorial use cases of a project, shared by every write path (editor, list
 * actions, screenshots, AI): save, publish, discard, restore, status.
 *
 * Invariants (audit S08, S01, S09, ADM-03):
 * - A write based on an expected revision compares and updates that same
 *   revision atomically (`updateMany where { id, revision }`): of two writes
 *   of the same version, exactly one succeeds, the other gets a conflict.
 * - A published project is never modified by a save: text edits go to
 *   `pendingRevision`, screenshot edits to `pendingImages`. Publication applies
 *   both in one transaction.
 * - Restoring the previous version prepares a draft: it goes through the
 *   current publication rules before it can be public again.
 */
import { Prisma } from "../../../lib/generated/prisma/client";
import {
  needsDisclosure,
  publicationCheck,
  revisionToData,
  snapshotRevision,
} from "../../../lib/project-editorial.js";
import {
  liveImageList,
  pendingImageList,
  planImagePublication,
  referencedImageIds,
  revisionImageList,
} from "../domain/revision-images.js";
import { projectCreateData } from "../domain/project-form.js";

export class RevisionConflictError extends Error {
  constructor(message = "Cette réalisation a été modifiée ailleurs (autre onglet, appareil ou assistant IA). Rechargez pour récupérer la dernière version : votre saisie reste affichée.") {
    super(message);
    this.code = "revision_conflict";
  }
}

const JSON_COLUMNS = ["en", "caseStudy", "pendingRevision", "previousRevision", "pendingImages"];

/** JSON columns need Prisma.DbNull instead of null. */
export function forPrisma(data) {
  const result = { ...data };
  for (const key of JSON_COLUMNS) if (key in result && result[key] === null) result[key] = Prisma.DbNull;
  return result;
}

/**
 * Atomic compare-and-set on the project revision.
 * @throws {RevisionConflictError} when the stored revision is not `expected`
 */
export async function updateAtRevision(db, id, expected, data) {
  if (!Number.isInteger(expected)) throw new RevisionConflictError("Version de la fiche absente : rechargez la page.");
  const result = await db.project.updateMany({
    where: { id, revision: expected },
    data: { ...forPrisma(data), revision: { increment: 1 } },
  });
  if (result.count !== 1) throw new RevisionConflictError();
  return expected + 1;
}

/** URLs of linked private repositories: a public page must never link to them. */
export async function privateRepoUrls(db, projectId) {
  if (!projectId) return [];
  const links = await db.projectRepository.findMany({
    where: { projectId, repository: { isPrivate: true } },
    select: { repository: { select: { htmlUrl: true } } },
  });
  return links.map((link) => link.repository.htmlUrl);
}

/** Publication rules evaluated against the current state (images, private repositories). */
export async function checkPublication(db, projectId, data, { disclosureConfirmedAt, imagesCount }) {
  const urls = await privateRepoUrls(db, projectId);
  return publicationCheck({
    ...data,
    imagesCount,
    privateRepoUrls: urls,
    privateRepository: urls.length > 0,
    disclosureConfirmedAt,
  });
}

/** Number of screenshots the project will show once the pending selection is published. */
function upcomingImagesCount(project) {
  const pending = pendingImageList(project);
  if (pending) return pending.length;
  return (project.images ?? []).filter((row) => row.isLive !== false).length;
}

/** Disclosure confirmation kept, granted or reset according to the new content. */
export function nextDisclosure(current, data, confirm) {
  if (confirm) return current.disclosureConfirmedAt ?? new Date();
  return needsDisclosure({ ...current, ...data }) ? null : current.disclosureConfirmedAt;
}

/** Creates a draft project from any source; returns its id. */
export async function createProjectDraft(db, draft, { origin = "manual", featured = false, order, disclosureConfirmedAt = null } = {}) {
  const last = order === undefined || order === 0 ? await db.project.aggregate({ _max: { order: true } }) : null;
  const created = await db.project.create({
    data: forPrisma({
      ...projectCreateData(draft),
      status: "draft",
      origin,
      featured,
      order: order || (last?._max.order ?? -1) + 1,
      disclosureConfirmedAt,
    }),
    select: { id: true, slug: true, revision: true },
  });
  return created;
}

/**
 * Saves editor content without publishing. Draft: columns updated. Published:
 * stored as pending revision, live page untouched. Atomic on `expected`.
 */
export async function saveProjectContent(db, current, { data, display, disclosureConfirmedAt, expected, toDraft = false }) {
  if (current.status === "published") {
    return updateAtRevision(db, current.id, expected, {
      ...display,
      disclosureConfirmedAt,
      pendingRevision: snapshotRevision({ ...current, ...data }),
      pendingRevisionAt: new Date(),
    });
  }
  return updateAtRevision(db, current.id, expected, {
    ...data,
    ...display,
    ...(toDraft ? { status: "draft" } : {}),
    disclosureConfirmedAt,
  });
}

/**
 * Applies a screenshot list to the rows when it becomes public. Rows still
 * referenced (previous version, other pending list) are kept but hidden.
 * @returns {Promise<string[]>} file references of removed rows, to clean up after commit
 */
async function applyImageList(tx, rows, list, keepIds) {
  const plan = planImagePublication(rows, list, keepIds);
  for (const update of plan.updates) await tx.projectImage.update({ where: { id: update.id }, data: update.data });
  if (plan.retire.length) await tx.projectImage.updateMany({ where: { id: { in: plan.retire } }, data: { isLive: false } });
  if (plan.remove.length) await tx.projectImage.deleteMany({ where: { id: { in: plan.remove.map((row) => row.id) } } });
  return plan.remove.map((row) => row.url);
}

/**
 * Publishes the editor content (and the pending screenshot selection) atomically.
 * @returns {Promise<{ ok: true, revision: number, removedFiles: string[] } | { ok: false, issues: object[] }>}
 */
export async function publishProject(db, id, { data, display, confirmDisclosure, expected }) {
  return db.$transaction(async (tx) => {
    const live = await tx.project.findUnique({ where: { id }, include: { images: true } });
    if (!live) throw new RevisionConflictError("Réalisation introuvable.");
    if (live.revision !== expected) throw new RevisionConflictError();
    const disclosureConfirmedAt = nextDisclosure(live, data, confirmDisclosure);
    const check = await checkPublication(tx, id, data, { disclosureConfirmedAt, imagesCount: upcomingImagesCount(live) });
    if (!check.ok) return { ok: false, issues: check.issues, disclosureConfirmedAt };

    const list = pendingImageList(live);
    const previous = live.status === "published" ? snapshotRevision(live) : live.previousRevision;
    const revision = await updateAtRevision(tx, id, expected, {
      ...data,
      ...display,
      status: "published",
      disclosureConfirmedAt,
      reviewReason: null,
      pendingRevision: null,
      pendingRevisionAt: null,
      pendingImages: null,
      previousRevision: previous ?? null,
      publishedAt: new Date(),
    });
    let removedFiles = [];
    if (list) removedFiles = await applyImageList(tx, live.images, list, referencedImageIds(previous));
    else if (live.status !== "published") {
      // First publication of a draft: every screenshot row becomes public.
      await tx.projectImage.updateMany({ where: { projectId: id }, data: { isLive: true } });
    }
    return { ok: true, revision, removedFiles };
  });
}

/** Drops the pending edits (text and screenshots) of a published project. */
export async function discardPendingRevision(db, id, expected) {
  return db.$transaction(async (tx) => {
    const project = await tx.project.findUnique({ where: { id }, include: { images: true } });
    if (!project) throw new RevisionConflictError("Réalisation introuvable.");
    const revision = await updateAtRevision(tx, id, expected ?? project.revision, {
      pendingRevision: null,
      pendingRevisionAt: null,
      pendingImages: null,
    });
    const keep = referencedImageIds(liveImageList(project.images), project.previousRevision);
    const orphans = project.images.filter((row) => row.isLive === false && !keep.has(row.id));
    if (orphans.length) await tx.projectImage.deleteMany({ where: { id: { in: orphans.map((row) => row.id) } } });
    return { revision, removedFiles: orphans.map((row) => row.url) };
  });
}

/**
 * Puts the previous version back as a draft to review (audit S09): for a
 * published project it becomes the pending revision, so the public page only
 * changes through a regular, checked publication. Links to repositories that
 * became private are removed from the restored content.
 * @returns {Promise<{ revision: number, removedPrivateLink: boolean }>}
 */
export async function restorePreviousRevision(db, id, expected) {
  return db.$transaction(async (tx) => {
    const project = await tx.project.findUnique({ where: { id }, include: { images: true } });
    if (!project?.previousRevision) throw new RevisionConflictError("Aucune version précédente à restaurer.");
    const restored = revisionToData(project.previousRevision);
    const clash = await tx.project.findFirst({ where: { slug: restored.slug, NOT: { id } }, select: { id: true } });
    if (clash) throw new RevisionConflictError("Le slug de la version précédente est utilisé par une autre réalisation.");

    const urls = (await privateRepoUrls(tx, id)).map((url) => url.toLowerCase().replace(/\/+$/, ""));
    const removedPrivateLink = Boolean(restored.githubUrl && urls.includes(restored.githubUrl.toLowerCase().replace(/\/+$/, "")));
    if (removedPrivateLink) restored.githubUrl = null;

    const rows = new Set(project.images.map((row) => row.id));
    const images = (revisionImageList(project.previousRevision) ?? []).filter((entry) => rows.has(entry.id));
    const base = expected ?? project.revision;
    if (project.status === "published") {
      const revision = await updateAtRevision(tx, id, base, {
        pendingRevision: snapshotRevision({ ...project, ...restored }),
        pendingRevisionAt: new Date(),
        pendingImages: revisionImageList(project.previousRevision) ? images : null,
      });
      return { revision, removedPrivateLink };
    }
    const revision = await updateAtRevision(tx, id, base, restored);
    if (revisionImageList(project.previousRevision)) {
      await applyImageList(tx, project.images, images, new Set(project.images.map((row) => row.id)));
    }
    return { revision, removedPrivateLink };
  });
}

/** Changes the status (list actions). Publishing a draft goes through the current rules. */
export async function setProjectStatus(db, id, status) {
  return db.$transaction(async (tx) => {
    const project = await tx.project.findUnique({ where: { id }, include: { images: true } });
    if (!project) throw new RevisionConflictError("Réalisation introuvable.");
    const publishing = status === "published" && project.status !== "published";
    if (publishing) {
      const check = await checkPublication(tx, id, project, {
        disclosureConfirmedAt: project.disclosureConfirmedAt,
        imagesCount: upcomingImagesCount(project),
      });
      if (!check.ok) return { ok: false, issues: check.issues };
    }
    await updateAtRevision(tx, id, project.revision, { status, ...(publishing ? { publishedAt: new Date() } : {}) });
    if (publishing) await tx.projectImage.updateMany({ where: { projectId: id }, data: { isLive: true } });
    return { ok: true };
  });
}
