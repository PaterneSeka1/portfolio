/**
 * Client IP from the request headers, with an explicit proxy trust (audit S13).
 * - On Vercel (VERCEL=1), the platform sets `x-real-ip` / the first
 *   `x-forwarded-for` entry itself: they are trusted.
 * - Elsewhere, forwarded headers are trusted only when TRUST_PROXY_HEADERS=1
 *   (the app runs behind a proxy that overwrites them); otherwise every client
 *   shares the "direct" key, which keeps the per-account limits meaningful.
 * @param {{ get(name: string): string | null }} headers
 * @param {Record<string, string | undefined>} [env]
 */
export function clientIp(headers, env = process.env) {
  const trusted = env.VERCEL === "1" || env.TRUST_PROXY_HEADERS === "1";
  if (!trusted) return "direct";
  const value = headers.get("x-real-ip") || headers.get("x-forwarded-for")?.split(",")[0];
  const ip = String(value ?? "").trim();
  return /^[0-9a-f:.]{2,45}$/i.test(ip) ? ip : "unknown";
}
