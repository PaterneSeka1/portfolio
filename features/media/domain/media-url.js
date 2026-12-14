/** Pure helpers on media URLs, safe for client components (no server import). */
/**
 * Next <Image> props for a screenshot URL (audit S03). Preview URLs carry a
 * short-lived token: they must not go through the shared image optimiser
 * cache, whose derivatives outlive the token. They are served directly
 * (private, no-store). Published URLs ("…/p") keep the optimiser; its cache
 * TTL is aligned on the media route (next.config.js minimumCacheTTL).
 * @param {string | null | undefined} url
 */
export function mediaImageProps(url) {
  const value = String(url ?? "");
  return value.startsWith("/api/media/") && !value.endsWith("/p") ? { unoptimized: true } : {};
}

/**
 * Next <Image> props for an absolute URL stored in the content (profile photo…). Only the
 * storage host of next.config.js goes through the optimiser; any other host (storage moved,
 * STORAGE_API_URL missing) is served directly instead of crashing the whole page with
 * "hostname is not configured".
 * @param {string | null | undefined} url
 */
export function remoteImageProps(url) {
  const value = String(url ?? "")
  if (!/^https?:\/\//i.test(value)) return {}
  try {
    const allowed = process.env.NEXT_PUBLIC_IMAGE_HOST || ""
    return allowed && new URL(value).host === allowed ? {} : { unoptimized: true }
  } catch {
    return { unoptimized: true }
  }
}
