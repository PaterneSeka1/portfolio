"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "../auth/current-user";
import { prisma } from "../prisma";
import { saveUploadedFile, validateFile } from "../storage";
import {
  moveEntry,
  nextPendingImages,
  reorderEntries,
  toImageEntry,
} from "../../features/projects/domain/revision-images.js";
import { forPrisma } from "../../features/projects/server/project-writes.js";
import { deleteFilesIfUnreferenced } from "../../features/media/server/references.js";

/**
 * Screenshots follow the editorial cycle of the text (audit S01):
 * - draft / archived project: rows are edited directly (nothing is public);
 * - published project: every change goes to the pending selection
 *   (`Project.pendingImages`); new files are stored as hidden rows
 *   (`isLive = false`). The public page changes only on publication.
 * Screenshot changes of one project are serialised by a row lock, and never
 * touch the text revision, so they do not conflict with an open editor.
 */

function revalidate(projectId) {
  revalidatePath("/", "layout");
  revalidatePath(`/admin/projets/${projectId}`);
}

const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];
const DEVICES = ["desktop", "mobile"];

const clean = (value, max) => String(value ?? "").trim().slice(0, max);

/** New screenshots are optimised and stored privately: public only once the project is published. */
async function storeScreenshot(file) {
  const error = validateFile(file);
  if (error) return { error };
  if (!IMAGE_TYPES.includes(file.type)) return { error: "Format non pris en charge : utilisez une image PNG, JPEG ou WebP." };
  try {
    return { saved: await saveUploadedFile(file, { visibility: "private", optimize: true }) };
  } catch (err) {
    if (err?.userMessage) return { error: err.userMessage };
    // The admin message stays generic; the real cause (e.g. 401: token mismatch) goes to the server logs.
    console.error("[storage] project image upload failed:", err?.message);
    return { error: "Le serveur de stockage n'a pas accepté le fichier. Réessayez dans un instant." };
  }
}

/**
 * Runs a screenshot change inside a transaction holding the project row lock.
 * `change(tx, project)` returns `{ list }` for a published project (new pending
 * selection) or performs direct row edits; it may return `files` to clean up.
 */
async function withProjectLock(projectId, change) {
  const outcome = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Project" WHERE id = ${projectId} FOR UPDATE`;
    const project = await tx.project.findUnique({ where: { id: projectId }, include: { images: true } });
    if (!project) return { error: "Réalisation introuvable." };
    const result = await change(tx, project, project.status === "published");
    if (result?.error) return result;
    if (result?.list) {
      await tx.project.update({
        where: { id: projectId },
        data: forPrisma({ pendingImages: result.list.map(toImageEntry), pendingRevisionAt: new Date() }),
      });
    }
    return { ...result, published: project.status === "published" };
  });
  if (outcome.error) return outcome;
  revalidate(projectId);
  if (outcome.files?.length) await deleteFilesIfUnreferenced(prisma, outcome.files).catch(() => null);
  return outcome;
}

const PENDING_NOTE = " La version en ligne ne changera qu'à la publication.";

export async function addProjectImageAction(projectId, prevState, formData) {
  await requireAdmin();
  const exists = await prisma.project.findUnique({ where: { id: projectId }, select: { id: true } });
  if (!exists) return { error: "Réalisation introuvable.", at: Date.now() };

  const alt = clean(formData.get("alt"), 200);
  if (alt.length < 5) {
    return {
      error: "Décrivez l'image en quelques mots (texte alternatif) pour l'accessibilité.",
      fieldErrors: { alt: "Le texte alternatif doit contenir au moins 5 caractères." },
      at: Date.now(),
    };
  }
  const { saved, error } = await storeScreenshot(formData.get("file"));
  if (error) return { error, at: Date.now() };

  const device = DEVICES.includes(String(formData.get("device"))) ? String(formData.get("device")) : null;
  const caption = clean(formData.get("caption"), 200) || null;
  const outcome = await withProjectLock(projectId, async (tx, project, published) => {
    const row = await tx.projectImage.create({
      data: {
        projectId,
        url: saved.url,
        private: saved.private,
        alt,
        caption,
        device,
        width: saved.width ?? null,
        height: saved.height ?? null,
        order: project.images.length,
        isLive: !published,
      },
      select: { id: true, alt: true, caption: true, device: true },
    });
    return published ? { id: row.id, list: nextPendingImages(project, (list) => [...list, row]) } : { id: row.id };
  });
  if (outcome.error) {
    await deleteFilesIfUnreferenced(prisma, [saved.url]).catch(() => null);
    return { error: outcome.error, at: Date.now() };
  }
  return { success: true, id: outcome.id, message: `Capture ajoutée.${outcome.published ? PENDING_NOTE : ""}`, at: Date.now() };
}

/** Replaces the file of a screenshot, keeping its position, alt text and caption. */
export async function replaceProjectImageAction(projectId, imageId, formData) {
  await requireAdmin();
  const image = await prisma.projectImage.findFirst({ where: { id: imageId, projectId } });
  if (!image) return { error: "Image introuvable." };
  const { saved, error } = await storeScreenshot(formData.get("file"));
  if (error) return { error };

  const outcome = await withProjectLock(projectId, async (tx, project, published) => {
    const current = project.images.find((row) => row.id === imageId);
    if (!current) return { error: "Image introuvable." };
    const fileData = { url: saved.url, private: saved.private, width: saved.width ?? null, height: saved.height ?? null };
    if (!published || current.isLive === false) {
      // Not public: the row itself can change.
      await tx.projectImage.update({ where: { id: imageId }, data: fileData });
      return { files: [current.url] };
    }
    // Public row: a hidden copy replaces it in the pending selection.
    const copy = await tx.projectImage.create({
      data: { projectId, ...fileData, alt: current.alt, caption: current.caption, device: current.device, order: current.order, isLive: false },
      select: { id: true },
    });
    return { list: nextPendingImages(project, (list) => list.map((entry) => (entry.id === imageId ? { ...entry, id: copy.id } : entry))) };
  });
  if (outcome.error) {
    await deleteFilesIfUnreferenced(prisma, [saved.url]).catch(() => null);
    return { error: outcome.error };
  }
  return { success: true, message: `Capture remplacée.${outcome.published ? PENDING_NOTE : ""}` };
}

export async function updateProjectImageAction(projectId, imageId, fields) {
  await requireAdmin();
  const data = {};
  if ("alt" in fields) {
    const alt = clean(fields.alt, 200);
    if (alt.length < 5) return { error: "Le texte alternatif doit contenir au moins 5 caractères." };
    data.alt = alt;
  }
  if ("caption" in fields) data.caption = clean(fields.caption, 200) || null;
  if ("device" in fields) data.device = DEVICES.includes(fields.device) ? fields.device : null;

  const outcome = await withProjectLock(projectId, async (tx, project, published) => {
    if (!project.images.some((row) => row.id === imageId)) return { error: "Image introuvable." };
    if (!published) {
      await tx.projectImage.update({ where: { id: imageId }, data });
      return {};
    }
    const list = nextPendingImages(project, (entries) => entries.map((entry) => (entry.id === imageId ? { ...entry, ...data } : entry)));
    if (!list.some((entry) => entry.id === imageId)) return { error: "Cette capture n'est plus dans la sélection en cours." };
    return { list };
  });
  if (outcome.error) return { error: outcome.error };
  return { success: true };
}

/** Kept for compatibility with the previous editor. */
export async function updateProjectImageAltAction(projectId, imageId, alt) {
  return updateProjectImageAction(projectId, imageId, { alt });
}

/** Reorders images; "cover" moves the image to the first position (used as the cover). */
export async function moveProjectImageAction(projectId, imageId, direction) {
  await requireAdmin();
  const outcome = await withProjectLock(projectId, async (tx, project, published) => {
    const list = nextPendingImages(project, (entries) => moveEntry(entries, imageId, direction) ?? entries);
    if (!list.some((entry) => entry.id === imageId)) return { error: "Image introuvable." };
    if (published) return { list };
    await applyDirectOrder(tx, list);
    return {};
  });
  if (outcome.error) return { error: outcome.error };
  return { success: true };
}

/** Full order after a drag and drop (ids of this project only). */
export async function reorderProjectImagesAction(projectId, ids) {
  await requireAdmin();
  const outcome = await withProjectLock(projectId, async (tx, project, published) => {
    let list = null;
    nextPendingImages(project, (entries) => {
      list = reorderEntries(entries, ids);
      return entries;
    });
    if (!list) return { error: "Ordre invalide : rechargez la page." };
    if (published) return { list };
    await applyDirectOrder(tx, list);
    return {};
  });
  if (outcome.error) return { error: outcome.error };
  return { success: true };
}

async function applyDirectOrder(tx, list) {
  for (const [order, entry] of list.entries()) await tx.projectImage.update({ where: { id: entry.id }, data: { order } });
}

/** Reuses an image of the media library (the file stays owned by the library). */
export async function attachMediaToProjectAction(projectId, mediaId) {
  await requireAdmin();
  const media = await prisma.media.findUnique({ where: { id: mediaId } });
  if (!media || !IMAGE_TYPES.includes(media.type)) return { error: "Cette image de la médiathèque n'est pas une capture utilisable." };
  const outcome = await withProjectLock(projectId, async (tx, project, published) => {
    const row = await tx.projectImage.create({
      data: {
        projectId,
        url: media.url,
        alt: media.alt && media.alt.length >= 5 ? media.alt : "Capture du projet",
        order: project.images.length,
        isLive: !published,
      },
      select: { id: true, alt: true, caption: true, device: true },
    });
    return published ? { list: nextPendingImages(project, (list) => [...list, row]) } : {};
  });
  if (outcome.error) return { error: outcome.error };
  return { success: true, message: `Image ajoutée aux captures.${outcome.published ? PENDING_NOTE : ""}` };
}

export async function deleteProjectImageAction(projectId, imageId) {
  await requireAdmin();
  const outcome = await withProjectLock(projectId, async (tx, project, published) => {
    const row = project.images.find((image) => image.id === imageId);
    if (!row) return { error: "Image introuvable." };
    if (!published) {
      await tx.projectImage.delete({ where: { id: imageId } });
      return { files: [row.url] };
    }
    // Published: removed from the pending selection; a hidden, unreferenced row is dropped now.
    const list = nextPendingImages(project, (entries) => entries.filter((entry) => entry.id !== imageId));
    const keep = new Set([...(Array.isArray(project.previousRevision?.images) ? project.previousRevision.images.map((entry) => entry.id) : [])]);
    if (row.isLive === false && !keep.has(row.id)) {
      await tx.projectImage.delete({ where: { id: imageId } });
      return { list, files: [row.url] };
    }
    return { list };
  });
  if (outcome.error) return { error: outcome.error };
  return { success: true, message: `Capture retirée.${outcome.published ? PENDING_NOTE : ""}` };
}
