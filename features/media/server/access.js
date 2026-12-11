/**
 * Public URLs of project screenshots.
 * - Legacy / media-library images keep their direct URL (already public).
 * - Private screenshots are served by /api/media/project/<id>/<access>:
 *   "p" for a published project (checked on every request), or a short-lived
 *   signed token for the admin preview (Next's image optimiser fetches the URL
 *   without cookies, so the token is in the path, not in a cookie).
 */
import { signValue, verifySignedValue } from "@/server/security/crypto.js";

const PREVIEW_TTL = 60 * 60;

function secret() {
  const value = process.env.SESSION_SECRET;
  return value ? `media:${value}` : null;
}

export function previewToken(imageId, now = Date.now()) {
  const key = secret();
  return key ? signValue(imageId, key, PREVIEW_TTL, now) : null;
}

export function verifyPreviewToken(imageId, token, now = Date.now()) {
  const key = secret();
  return Boolean(key) && verifySignedValue(imageId, token, key, now);
}

/** @param {{ id: string, url: string, private?: boolean }} image */
export function imageUrl(image, { preview = false } = {}) {
  if (!image?.private) return image?.url;
  const access = preview ? previewToken(image.id) : "p";
  return `/api/media/project/${encodeURIComponent(image.id)}/${access ?? "p"}`;
}


export { mediaImageProps } from "../domain/media-url.js";
