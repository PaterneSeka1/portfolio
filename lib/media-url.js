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
