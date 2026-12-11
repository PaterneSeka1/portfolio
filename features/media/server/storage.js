import { writeFile, mkdir, unlink, readFile } from "fs/promises";
import path from "path";

const UPLOAD_DIR = path.join(/*turbopackIgnore: true*/ process.cwd(), "public", "uploads");
/** Private files in development: outside public/, never served statically. */
const PRIVATE_DIR = path.join(/*turbopackIgnore: true*/ process.cwd(), "storage", "private");
const ALLOWED_TYPES = ["image/png", "image/jpeg", "image/webp", "image/svg+xml", "application/pdf"];
const MAX_SIZE = 4 * 1024 * 1024;
/** Reference stored in the database for a private file (never a public URL). */
export const PRIVATE_PREFIX = "private:";

const STORAGE_API_URL = process.env.STORAGE_API_URL?.replace(/\/$/, "");
const STORAGE_API_TOKEN = process.env.STORAGE_API_TOKEN;
const remote = () => Boolean(STORAGE_API_URL && STORAGE_API_TOKEN);

export function validateFile(file) {
  if (!file || file.size === 0) return "Aucun fichier fourni.";
  if (!ALLOWED_TYPES.includes(file.type)) return "Type de fichier non autorisé.";
  if (file.size > MAX_SIZE) return "Fichier trop volumineux (4 Mo maximum).";
  return null;
}

/**
 * Real content type from the first bytes (the browser-declared type is not trusted).
 * @param {Uint8Array} bytes
 */
export function sniffType(bytes) {
  const b = bytes;
  if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length >= 12 && String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP") return "image/webp";
  if (b.length >= 5 && String.fromCharCode(...b.slice(0, 5)) === "%PDF-") return "application/pdf";
  const head = Buffer.from(b.slice(0, 512)).toString("utf8").trimStart().toLowerCase();
  if (head.startsWith("<svg") || (head.startsWith("<?xml") && head.includes("<svg"))) return "image/svg+xml";
  return null;
}

/** The declared type must match the real content (blocks renamed executables, HTML…). */
export function checkSignature(bytes, declaredType) {
  const real = sniffType(bytes);
  if (!real) return "Contenu du fichier non reconnu.";
  if (real !== declaredType) return "Le contenu du fichier ne correspond pas à son format.";
  return null;
}

/**
 * Screenshot optimisation: EXIF orientation applied, metadata removed (sharp
 * drops it by default), width capped, WebP near-lossless so thin dashboard
 * texts stay sharp. Falls back to the original when sharp is unavailable or
 * when the result is not smaller.
 */
export async function optimizeScreenshot(buffer, type) {
  if (!["image/png", "image/jpeg", "image/webp"].includes(type)) return { buffer, type, width: null, height: null };
  let sharp;
  try {
    ({ default: sharp } = await import("sharp"));
  } catch {
    return { buffer, type, width: null, height: null };
  }
  let output;
  try {
    const pipeline = sharp(buffer, { failOn: "error", limitInputPixels: 50_000_000 }).rotate().resize({ width: 2560, withoutEnlargement: true });
    output = await (type === "image/jpeg" ? pipeline.webp({ quality: 88 }) : pipeline.webp({ nearLossless: true, quality: 90 })).toBuffer({ resolveWithObject: true });
  } catch {
    throw Object.assign(new Error("Image illisible ou corrompue."), { userMessage: "Image illisible ou corrompue." });
  }
  if (output.data.length < buffer.length || type !== "image/webp") {
    return { buffer: output.data, type: "image/webp", width: output.info.width, height: output.info.height };
  }
  const meta = await sharp(buffer).metadata();
  return { buffer, type, width: meta.width ?? null, height: meta.height ?? null };
}

const EXTENSIONS = { "image/png": ".png", "image/jpeg": ".jpg", "image/webp": ".webp", "image/svg+xml": ".svg", "application/pdf": ".pdf" };

let remoteCapabilities = null;

/** Capabilities announced by the storage server (cached per process). */
async function storageCapabilities() {
  if (remoteCapabilities) return remoteCapabilities;
  const res = await fetch(`${STORAGE_API_URL}/health`, { cache: "no-store" }).catch(() => null);
  const json = res?.ok ? await res.json().catch(() => null) : null;
  remoteCapabilities = { privateUploads: Boolean(json?.capabilities?.privateUploads) };
  return remoteCapabilities;
}

const incompatibleStorage = () =>
  Object.assign(new Error("Le serveur de stockage ne sait pas garder un fichier privé."), {
    userMessage: "Le serveur de stockage doit être mis à jour pour accepter les captures privées : rien n'a été enregistré.",
    code: "storage_incompatible",
  });

/**
 * Remote upload. A private upload never succeeds publicly (audit S02): the
 * server capabilities are checked first, the answer must confirm a private
 * file, and a file accidentally stored publicly is deleted before failing.
 */
async function saveRemote(buffer, type, { visibility }) {
  if (visibility === "private" && !(await storageCapabilities()).privateUploads) throw incompatibleStorage();
  const body = new FormData();
  body.append("file", new Blob([buffer], { type }), `upload${EXTENSIONS[type] ?? ""}`);
  const res = await fetch(`${STORAGE_API_URL}/upload${visibility === "private" ? "?visibility=private" : ""}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${STORAGE_API_TOKEN}` },
    body,
  });
  if (!res.ok) throw new Error(`Échec de l'upload distant (${res.status}).`);
  const json = await res.json();
  if (visibility === "private") {
    if (json.visibility === "private" && json.filename) return { url: `${PRIVATE_PREFIX}${json.filename}`, private: true };
    // Compensation: the file was stored publicly although a private file was requested.
    if (json.url) await deleteUploadedFile(json.url).catch(() => null);
    remoteCapabilities = null;
    throw incompatibleStorage();
  }
  return { url: json.url, private: false };
}

/** Test hook: forget the cached capabilities. */
export function resetStorageCapabilities() {
  remoteCapabilities = null;
}

async function saveLocal(buffer, type, { visibility }) {
  const dir = visibility === "private" ? PRIVATE_DIR : UPLOAD_DIR;
  await mkdir(dir, { recursive: true });
  const filename = `${crypto.randomUUID()}${EXTENSIONS[type] ?? ""}`;
  await writeFile(path.join(/*turbopackIgnore: true*/ dir, filename), buffer);
  return visibility === "private" ? { url: `${PRIVATE_PREFIX}${filename}`, private: true } : { url: `/uploads/${filename}`, private: false };
}

/**
 * Stores an uploaded file after checking its real type.
 * @param {File} file
 * @param {{ visibility?: "public"|"private", optimize?: boolean }} [options]
 * @returns {Promise<{ url: string, type: string, size: number, private: boolean, width?: number|null, height?: number|null }>}
 */
export async function saveUploadedFile(file, { visibility = "public", optimize = false } = {}) {
  let buffer = Buffer.from(await file.arrayBuffer());
  const signatureError = checkSignature(buffer, file.type);
  if (signatureError) throw Object.assign(new Error(signatureError), { userMessage: signatureError });
  let type = file.type;
  let width = null;
  let height = null;
  if (optimize) ({ buffer, type, width, height } = await optimizeScreenshot(buffer, type));
  const saved = remote() ? await saveRemote(buffer, type, { visibility }) : await saveLocal(buffer, type, { visibility });
  return { ...saved, type, size: buffer.length, width, height };
}

const privateName = (ref) => path.basename(String(ref).slice(PRIVATE_PREFIX.length));

/** Reads a private file (server side only). */
export async function readPrivateFile(ref) {
  if (!String(ref).startsWith(PRIVATE_PREFIX)) return null;
  const filename = privateName(ref);
  if (!/^[A-Za-z0-9-]+\.(png|jpg|webp|svg|pdf)$/.test(filename)) return null;
  if (remote()) {
    const res = await fetch(`${STORAGE_API_URL}/private/${filename}`, { headers: { Authorization: `Bearer ${STORAGE_API_TOKEN}` }, cache: "no-store" });
    if (!res.ok) return null;
    return Buffer.from(await res.arrayBuffer());
  }
  return readFile(path.join(PRIVATE_DIR, filename)).catch(() => null);
}

/**
 * Deletes a stored file. With `strict`, a storage failure throws (the caller
 * reports it and may retry); otherwise it is ignored, as before.
 */
export async function deleteUploadedFile(url, { strict = false } = {}) {
  if (!url) return;
  const fail = (message) => {
    if (strict) throw new Error(message);
  };
  const remoteDelete = async (target) => {
    const res = await fetch(target, { method: "DELETE", headers: { Authorization: `Bearer ${STORAGE_API_TOKEN}` } }).catch(() => null);
    if (!res) return fail("Serveur de stockage injoignable.");
    if (!res.ok && res.status !== 404) fail(`Suppression refusée par le stockage (${res.status}).`);
  };
  const localDelete = async (file) => {
    await unlink(file).catch((error) => (error?.code === "ENOENT" ? null : fail(error?.message ?? "Suppression impossible.")));
  };

  if (String(url).startsWith(PRIVATE_PREFIX)) {
    const filename = privateName(url);
    if (remote()) return remoteDelete(`${STORAGE_API_URL}/upload/${filename}?visibility=private`);
    return localDelete(path.join(PRIVATE_DIR, filename));
  }

  if (remote()) {
    if (!url.startsWith(`${STORAGE_API_URL}/`)) return;
    const filename = path.basename(new URL(url).pathname);
    return remoteDelete(`${STORAGE_API_URL}/upload/${filename}`);
  }

  if (url.startsWith("/uploads/")) {
    const filename = path.basename(url);
    return localDelete(path.join(UPLOAD_DIR, filename));
  }
}

async function listLocalDir(dir) {
  const { readdir, stat } = await import("fs/promises");
  const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
  const files = [];
  for (const entry of entries) {
    if (!entry.isFile() || entry.name.startsWith(".")) continue;
    const info = await stat(path.join(dir, entry.name));
    files.push({ name: entry.name, size: info.size, mtime: info.mtime.toISOString() });
  }
  return files;
}

/**
 * Inventory of stored files, as database references ("private:name" or the public URL).
 * @returns {Promise<{ ref: string, name: string, private: boolean, size: number, mtime: string }[]>}
 */
export async function listStoredFiles() {
  let listing;
  if (remote()) {
    const res = await fetch(`${STORAGE_API_URL}/files`, { headers: { Authorization: `Bearer ${STORAGE_API_TOKEN}` }, cache: "no-store" });
    if (!res.ok) throw new Error(res.status === 404 ? "Le serveur de stockage doit être mis à jour (route /files)." : `Inventaire impossible (${res.status}).`);
    listing = await res.json();
  } else {
    listing = { public: await listLocalDir(UPLOAD_DIR), private: await listLocalDir(PRIVATE_DIR) };
  }
  const publicRef = (name) => (remote() ? `${STORAGE_API_URL}/uploads/${name}` : `/uploads/${name}`);
  return [
    ...(listing.public ?? []).map((file) => ({ ...file, private: false, ref: publicRef(file.name) })),
    ...(listing.private ?? []).map((file) => ({ ...file, private: true, ref: `${PRIVATE_PREFIX}${file.name}` })),
  ];
}

/**
 * Files that nothing references any more. Pure: `references` are every URL or
 * text stored in the database. Recent files are kept (an upload may be in progress).
 */
export function findOrphans(files, references, { now = Date.now(), minAgeMs = 24 * 3600_000 } = {}) {
  const haystack = references.filter(Boolean).join("\n");
  return files.filter((file) => now - new Date(file.mtime).getTime() >= minAgeMs && !haystack.includes(file.name));
}
