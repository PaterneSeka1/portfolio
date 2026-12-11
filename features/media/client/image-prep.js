/**
 * Prepares an image chosen on a phone before it is sent through a Server
 * Action (4 MB limit, features/media/server/storage.js): photos from the camera or large
 * screenshots are resized and re-encoded on the device. The server still
 * checks the real type, re-optimises and strips metadata: this is a comfort
 * step, never a security one. Nothing is stored on the device.
 */
export const UPLOAD_MAX_BYTES = 4 * 1024 * 1024;
export const UPLOAD_TYPES = ["image/png", "image/jpeg", "image/webp"];
/** Same width cap as the server optimiser; tall phone screenshots keep their height ratio. */
export const MAX_WIDTH = 2560;
export const MAX_HEIGHT = 5120;

/** Dimensions that fit within the caps, preserving the ratio (pure). */
export function fitWithin(width, height, maxWidth = MAX_WIDTH, maxHeight = MAX_HEIGHT) {
  if (!width || !height) return { width: 0, height: 0 };
  const ratio = Math.min(1, maxWidth / width, maxHeight / height);
  return { width: Math.max(1, Math.round(width * ratio)), height: Math.max(1, Math.round(height * ratio)) };
}

/** Does this file need a client-side conversion before upload? (pure) */
export function needsPreparation(file) {
  if (!file?.type?.startsWith("image/") || file.type === "image/svg+xml") return false;
  return !UPLOAD_TYPES.includes(file.type) || file.size > UPLOAD_MAX_BYTES;
}

/** Stable key of a picked file, to ignore the same file selected twice (pure). */
export const fileKey = (file) => `${file.name}|${file.size}|${file.lastModified ?? 0}`;

const renamed = (name, type) => `${String(name || "capture").replace(/\.[a-z0-9]+$/i, "") || "capture"}${type === "image/webp" ? ".webp" : ".jpg"}`;

function toBlob(canvas, type, quality) {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/**
 * @param {File} file
 * @returns {Promise<{ file: File, converted: boolean } | { error: string }>}
 */
export async function prepareImage(file) {
  if (!file?.type?.startsWith("image/") || file.type === "image/svg+xml") return { error: "Format non pris en charge (PNG, JPEG ou WebP)." };
  if (!needsPreparation(file)) return { file, converted: false };

  let bitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    return { error: "Image illisible sur cet appareil (format HEIC ?). Choisissez « JPEG / Le plus compatible » dans les réglages de l'appareil photo, ou une capture PNG." };
  }

  try {
    let { width, height } = fitWithin(bitmap.width, bitmap.height);
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d", { alpha: false });
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, width, height);
      context.drawImage(bitmap, 0, 0, width, height);
      for (const quality of [0.92, 0.85, 0.78]) {
        // WebP keeps small texts sharper; Safari < 17 cannot encode it and falls back to PNG: use JPEG then.
        let blob = await toBlob(canvas, "image/webp", quality);
        if (!blob || blob.type !== "image/webp") blob = await toBlob(canvas, "image/jpeg", quality);
        if (blob && blob.size <= UPLOAD_MAX_BYTES) {
          return { file: new File([blob], renamed(file.name, blob.type), { type: blob.type, lastModified: Date.now() }), converted: true };
        }
      }
      width = Math.round(width * 0.8);
      height = Math.round(height * 0.8);
    }
    return { error: "Image trop lourde, même après réduction. Choisissez une image plus petite." };
  } finally {
    bitmap.close?.();
  }
}
