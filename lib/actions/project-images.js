"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "../auth/current-user";
import { prisma } from "../prisma";
import { saveUploadedFile, deleteUploadedFile, validateFile } from "../storage";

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

export async function addProjectImageAction(projectId, prevState, formData) {
  await requireAdmin();
  const project = await prisma.project.findUnique({ where: { id: projectId }, select: { id: true } });
  if (!project) return { error: "Réalisation introuvable.", at: Date.now() };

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
  const image = await prisma.$transaction(async (tx) => {
    const count = await tx.projectImage.count({ where: { projectId } });
    return tx.projectImage.create({
      data: {
        projectId,
        url: saved.url,
        private: saved.private,
        alt,
        caption: clean(formData.get("caption"), 200) || null,
        device,
        width: saved.width ?? null,
        height: saved.height ?? null,
        order: count,
      },
      select: { id: true },
    });
  });

  revalidate(projectId);
  return {
    success: true,
    id: image.id,
    message: saved.degraded ? "Capture ajoutée, mais stockée publiquement : mettez à jour le serveur de stockage." : "Capture ajoutée.",
    warning: Boolean(saved.degraded),
    at: Date.now(),
  };
}

/** Replaces the file of a screenshot, keeping its position, alt text and caption. */
export async function replaceProjectImageAction(projectId, imageId, formData) {
  await requireAdmin();
  const image = await prisma.projectImage.findFirst({ where: { id: imageId, projectId } });
  if (!image) return { error: "Image introuvable." };
  const { saved, error } = await storeScreenshot(formData.get("file"));
  if (error) return { error };
  await prisma.projectImage.update({
    where: { id: imageId },
    data: { url: saved.url, private: saved.private, width: saved.width ?? null, height: saved.height ?? null },
  });
  await deleteIfUnused(image.url);
  revalidate(projectId);
  return { success: true };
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
  const updated = await prisma.projectImage.updateMany({ where: { id: imageId, projectId }, data });
  if (!updated.count) return { error: "Image introuvable." };
  revalidate(projectId);
  return { success: true };
}

/** Kept for compatibility with the previous editor. */
export async function updateProjectImageAltAction(projectId, imageId, alt) {
  return updateProjectImageAction(projectId, imageId, { alt });
}

/** Reorders images; "cover" moves the image to the first position (used as the cover). */
export async function moveProjectImageAction(projectId, imageId, direction) {
  await requireAdmin();
  const images = await prisma.projectImage.findMany({ where: { projectId }, orderBy: { order: "asc" }, select: { id: true } });
  const index = images.findIndex((image) => image.id === imageId);
  if (index < 0) return { error: "Image introuvable." };

  const [moved] = images.splice(index, 1);
  const target = direction === "cover" ? 0 : direction === "up" ? Math.max(0, index - 1) : Math.min(images.length, index + 1);
  images.splice(target, 0, moved);

  await prisma.$transaction(
    images.map((image, order) => prisma.projectImage.update({ where: { id: image.id }, data: { order } }))
  );
  revalidate(projectId);
  return { success: true };
}

/** Full order after a drag and drop (ids of this project only). */
export async function reorderProjectImagesAction(projectId, ids) {
  await requireAdmin();
  const images = await prisma.projectImage.findMany({ where: { projectId }, select: { id: true } });
  const known = new Set(images.map((image) => image.id));
  if (!Array.isArray(ids) || ids.length !== known.size || !ids.every((id) => known.has(id))) return { error: "Ordre invalide : rechargez la page." };
  await prisma.$transaction(ids.map((id, order) => prisma.projectImage.update({ where: { id }, data: { order } })));
  revalidate(projectId);
  return { success: true };
}

/** Reuses an image of the media library (the file stays owned by the library). */
export async function attachMediaToProjectAction(projectId, mediaId) {
  await requireAdmin();
  const media = await prisma.media.findUnique({ where: { id: mediaId } });
  if (!media || !IMAGE_TYPES.includes(media.type)) return { error: "Cette image de la médiathèque n'est pas une capture utilisable." };
  await prisma.$transaction(async (tx) => {
    const count = await tx.projectImage.count({ where: { projectId } });
    await tx.projectImage.create({ data: { projectId, url: media.url, alt: media.alt && media.alt.length >= 5 ? media.alt : "Capture du projet", order: count } });
  });
  revalidate(projectId);
  return { success: true };
}

/** A file is deleted only when nothing else uses it (other project, media library, profile, settings). */
async function deleteIfUnused(url) {
  const [images, media, profile, settings] = await Promise.all([
    prisma.projectImage.count({ where: { url } }),
    prisma.media.count({ where: { url } }),
    prisma.profile.count({ where: { OR: [{ heroPhoto: url }, { cvUrl: url }] } }),
    prisma.siteSettings.count({ where: { ogImage: url } }),
  ]);
  if (images + media + profile + settings === 0) await deleteUploadedFile(url);
}

export async function deleteProjectImageAction(projectId, imageId) {
  await requireAdmin();
  const image = await prisma.projectImage.findFirst({ where: { id: imageId, projectId } });
  if (!image) return { error: "Image introuvable." };
  await prisma.projectImage.delete({ where: { id: imageId } });
  await deleteIfUnused(image.url);
  revalidate(projectId);
  return { success: true };
}
