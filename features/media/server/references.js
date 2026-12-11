/**
 * Single owner of "is this stored file still used?" (audit S11).
 *
 * A file may be referenced by a project screenshot row (live, pending or kept
 * for the previous version), the media library, the profile (portrait, CV),
 * the site settings and brand (OG image, logo, favicon) or any JSON content of
 * a project (case study, translation, pending / previous revisions). A file is
 * physically deleted only when none of them mentions it any more; a storage
 * failure is reported, never swallowed.
 */
import { deleteUploadedFile, PRIVATE_PREFIX } from "../../../lib/storage.js";

/** Every value that may contain a file reference (URLs, and JSON texts that may embed one). */
export async function allMediaReferences(db) {
  const [images, media, profiles, settings, brands, projects, events] = await Promise.all([
    db.projectImage.findMany({ select: { url: true } }),
    db.media.findMany({ select: { url: true } }),
    db.profile.findMany({ select: { heroPhoto: true, cvUrl: true } }),
    db.siteSettings.findMany({ select: { ogImage: true } }),
    db.brandSettings.findMany({ select: { logoUrl: true, faviconUrl: true, ogImage: true } }),
    db.project.findMany({ select: { caseStudy: true, en: true, pendingRevision: true, previousRevision: true } }),
    db.appearanceEvent ? db.appearanceEvent.findMany({ select: { media: true } }).catch(() => []) : [],
  ]);
  return [
    ...images.map((row) => row.url),
    ...media.map((row) => row.url),
    ...profiles.flatMap((row) => [row.heroPhoto, row.cvUrl]),
    ...settings.map((row) => row.ogImage),
    ...brands.flatMap((row) => [row.logoUrl, row.faviconUrl, row.ogImage]),
    ...projects.map((row) => JSON.stringify(row)),
    ...events.map((row) => JSON.stringify(row.media ?? null)),
  ].filter(Boolean);
}

/** File name part of a reference ("private:abc.webp", "/uploads/abc.webp", "https://…/abc.webp"). */
export function fileKey(ref) {
  const value = String(ref ?? "");
  if (value.startsWith(PRIVATE_PREFIX)) return value.slice(PRIVATE_PREFIX.length);
  const clean = value.split(/[?#]/)[0];
  return clean.slice(clean.lastIndexOf("/") + 1);
}

/** Pure: is `ref` mentioned by one of the references? */
export function isReferenced(ref, references) {
  const key = fileKey(ref);
  if (!key) return true; // Unknown shape: never delete.
  return references.some((value) => String(value).includes(key));
}

/**
 * Deletes the file of each reference that nothing uses any more.
 * @returns {Promise<{ deleted: string[], kept: string[], failed: { ref: string, error: string }[] }>}
 */
export async function deleteFilesIfUnreferenced(db, refs) {
  const unique = [...new Set((refs ?? []).filter(Boolean).map(String))];
  const result = { deleted: [], kept: [], failed: [] };
  if (!unique.length) return result;
  const references = await allMediaReferences(db);
  for (const ref of unique) {
    if (isReferenced(ref, references)) {
      result.kept.push(ref);
      continue;
    }
    try {
      await deleteUploadedFile(ref, { strict: true });
      result.deleted.push(ref);
    } catch (error) {
      console.error("[media] file cleanup failed:", fileKey(ref), error?.message);
      result.failed.push({ ref, error: error?.message ?? "Suppression impossible" });
    }
  }
  return result;
}
