"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "../auth/current-user";
import { prisma } from "../prisma";
import { saveUploadedFile, deleteUploadedFile, validateFile, listStoredFiles, findOrphans } from "../storage";

export async function uploadMediaAction(prevState, formData) {
  await requireAdmin();

  const file = formData.get("file");
  const error = validateFile(file);
  if (error) return { error, at: Date.now() };

  const alt = String(formData.get("alt") || "").trim();
  if (file.type.startsWith("image/") && alt.length < 5) {
    return { error: "Ajoutez un texte alternatif d'au moins 5 caractères pour cette image.", at: Date.now() };
  }

  let saved;
  try {
    saved = await saveUploadedFile(file);
  } catch (err) {
    console.error("[storage] media upload failed:", err?.message);
    return { error: err?.userMessage ?? "Le serveur de stockage n'a pas accepté le fichier. Réessayez dans un instant.", at: Date.now() };
  }
  await prisma.media.create({ data: { url: saved.url, alt, type: saved.type, size: saved.size } });

  revalidatePath("/admin/medias");
  return { success: true, message: "Fichier ajouté à la médiathèque.", at: Date.now() };
}

export async function updateMediaAltAction(id, alt) {
  await requireAdmin();
  const value = String(alt ?? "").trim();
  await prisma.media.update({ where: { id }, data: { alt: value || null } });
  revalidatePath("/admin/medias");
  return { success: true };
}

export async function deleteMediaAction(id) {
  await requireAdmin();
  const media = await prisma.media.delete({ where: { id } });
  // A library image reused as a project screenshot stays on the storage.
  const used = await prisma.projectImage.count({ where: { url: media.url } });
  if (!used) await deleteUploadedFile(media.url);
  revalidatePath("/admin/medias");
  return { success: true };
}

/** Every place a stored file can be referenced (URLs, and texts that may embed one). */
async function allReferences() {
  const [images, media, profiles, settings, brands, projects] = await Promise.all([
    prisma.projectImage.findMany({ select: { url: true } }),
    prisma.media.findMany({ select: { url: true } }),
    prisma.profile.findMany({ select: { heroPhoto: true, cvUrl: true } }),
    prisma.siteSettings.findMany({ select: { ogImage: true } }),
    prisma.brandSettings.findMany({ select: { logoUrl: true, faviconUrl: true, ogImage: true } }),
    prisma.project.findMany({ select: { caseStudy: true, en: true, pendingRevision: true, previousRevision: true } }),
  ]);
  return [
    ...images.map((i) => i.url),
    ...media.map((m) => m.url),
    ...profiles.flatMap((p) => [p.heroPhoto, p.cvUrl]),
    ...settings.map((s) => s.ogImage),
    ...brands.flatMap((b) => [b.logoUrl, b.faviconUrl, b.ogImage]),
    ...projects.map((p) => JSON.stringify(p)),
  ];
}

/** Lists stored files that are no longer used anywhere (older than 24 h). Nothing is deleted. */
export async function findOrphanFilesAction() {
  await requireAdmin();
  try {
    const orphans = findOrphans(await listStoredFiles(), await allReferences());
    return { success: true, orphans: orphans.map(({ ref, name, size, mtime, private: isPrivate }) => ({ ref, name, size, mtime, private: isPrivate })) };
  } catch (error) {
    return { error: error.message ?? "Inventaire du stockage impossible." };
  }
}

/** Deletes the selected orphans, after checking again that they are still unused. */
export async function deleteOrphanFilesAction(refs) {
  await requireAdmin();
  const wanted = new Set((Array.isArray(refs) ? refs : []).map(String));
  const orphans = findOrphans(await listStoredFiles(), await allReferences()).filter((file) => wanted.has(file.ref));
  for (const file of orphans) await deleteUploadedFile(file.ref);
  return { success: true, count: orphans.length };
}
