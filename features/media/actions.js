"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/server/auth/current-user";
import { prisma } from "@/server/db/prisma";
import { saveUploadedFile, deleteUploadedFile, validateFile, listStoredFiles, findOrphans } from "./server/storage";
import { allMediaReferences, deleteFilesIfUnreferenced } from "./server/references.js";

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
  // The file stays while anything else uses it (screenshot, profile, CV, OG image, revisions…).
  const cleanup = await deleteFilesIfUnreferenced(prisma, [media.url]);
  revalidatePath("/admin/medias");
  if (cleanup.failed.length) {
    return { success: true, warning: "Entrée supprimée, mais le fichier n'a pas pu être effacé du stockage : il apparaîtra dans « Fichiers inutilisés » pour réessayer." };
  }
  return { success: true, kept: cleanup.kept.length > 0 };
}

const allReferences = () => allMediaReferences(prisma);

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
  const failed = [];
  for (const file of orphans) {
    try {
      await deleteUploadedFile(file.ref, { strict: true });
    } catch (error) {
      failed.push({ ref: file.ref, error: error?.message ?? "Suppression impossible" });
    }
  }
  return { success: true, count: orphans.length - failed.length, failed };
}
