/**
 * Fetch of an untrusted public URL (site linked to a GitHub repository), for
 * the AI sources (audit S06, OWASP SSRF prevention):
 * - HTTPS only, default port, no credentials, a real domain name (trailing
 *   dot normalised), no internal suffixes;
 * - DNS resolution checked at connection time: every resolved address must be
 *   public, and the socket connects to that validated address (pinned through
 *   the `lookup` option, so a second resolution cannot change the target);
 * - each redirect is validated again, with a bounded number of hops;
 * - global timeout, and a byte cap applied while streaming (the body is never
 *   fully downloaded before truncation).
 */
import https from "node:https";
import dns from "node:dns";
import net from "node:net";

const BLOCKED_SUFFIX = /\.(local|localhost|internal|intranet|lan|home|corp|test|invalid|example|onion|arpa)$/;

/** Hostname without the trailing dot, lowercased. */
export const normalizeHost = (host) => String(host ?? "").toLowerCase().replace(/\.+$/, "");

/** Syntactic check (no network). */
export function isSafePublicUrl(value) {
  let url;
  try {
    url = new URL(String(value));
  } catch {
    return false;
  }
  if (url.protocol !== "https:" || url.username || url.password || (url.port && url.port !== "443")) return false;
  const host = normalizeHost(url.hostname);
  if (!host.includes(".") || net.isIP(host.replace(/^\[|\]$/g, "")) || host === "localhost") return false;
  return !BLOCKED_SUFFIX.test(host);
}

function ipv4ToInt(ip) {
  return ip.split(".").reduce((acc, part) => (acc << 8) + Number(part), 0) >>> 0;
}

const V4_BLOCKS = [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.88.99.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
].map(([base, bits]) => [ipv4ToInt(base), bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0]);

/** True only for globally routable unicast addresses. */
export function isPublicAddress(address) {
  const ip = String(address ?? "").toLowerCase();
  const family = net.isIP(ip);
  if (family === 4) {
    const value = ipv4ToInt(ip);
    return !V4_BLOCKS.some(([base, mask]) => (value & mask) >>> 0 === (base & mask) >>> 0);
  }
  if (family === 6) {
    const mapped = ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return isPublicAddress(mapped[1]);
    if (ip === "::" || ip === "::1") return false;
    if (/^(fc|fd)/.test(ip)) return false; // unique local
    if (/^fe[89ab]/.test(ip)) return false; // link local
    if (/^ff/.test(ip)) return false; // multicast
    if (/^2001:db8/.test(ip) || /^64:ff9b/.test(ip) || /^100::/.test(ip)) return false; // documentation, NAT64, discard
    return true;
  }
  return false;
}

/** `lookup` for http(s).request that refuses any non-public resolution and pins the validated address. */
export function guardedLookup(lookupImpl = dns.lookup) {
  return (hostname, options, callback) => {
    const cb = typeof options === "function" ? options : callback;
    const opts = typeof options === "object" && options ? options : {};
    lookupImpl(normalizeHost(hostname), { all: true }, (error, addresses) => {
      if (error) return cb(error);
      const list = Array.isArray(addresses) ? addresses : [{ address: addresses, family: net.isIP(addresses) }];
      if (!list.length || list.some((entry) => !isPublicAddress(entry.address))) {
        return cb(Object.assign(new Error("Destination interdite (adresse non publique)."), { code: "EBLOCKED" }));
      }
      if (opts.all) return cb(null, list);
      return cb(null, list[0].address, list[0].family);
    });
  };
}

/**
 * @param {string} startUrl
 * @param {{ maxBytes?: number, timeoutMs?: number, maxRedirects?: number, accept?: string, contentType?: RegExp,
 *           lookup?: typeof dns.lookup, request?: typeof https.request, userAgent?: string }} [options]
 * @returns {Promise<{ url: string, status: number, contentType: string, body: string, truncated: boolean } | null>}
 */
export async function safePublicFetch(
  startUrl,
  {
    maxBytes = 600_000,
    timeoutMs = 8000,
    maxRedirects = 3,
    accept = "text/html",
    contentType = /text\/html/i,
    lookup = dns.lookup,
    request = https.request,
    userAgent = "portfolio-github-sync",
  } = {}
) {
  const deadline = Date.now() + timeoutMs;
  let url = startUrl;
  for (let hop = 0; hop <= maxRedirects; hop += 1) {
    if (!isSafePublicUrl(url)) return null;
    const remaining = deadline - Date.now();
    if (remaining <= 0) return null;
    const result = await fetchOnce(url, { maxBytes, timeoutMs: remaining, accept, lookup, request, userAgent }).catch(() => null);
    if (!result) return null;
    if (result.redirect) {
      try {
        url = new URL(result.redirect, url).toString();
      } catch {
        return null;
      }
      continue;
    }
    if (result.status < 200 || result.status >= 300 || !contentType.test(result.contentType)) return null;
    return { url, status: result.status, contentType: result.contentType, body: result.body, truncated: result.truncated };
  }
  return null;
}

function fetchOnce(url, { maxBytes, timeoutMs, accept, lookup, request, userAgent }) {
  return new Promise((resolve, reject) => {
    const target = new URL(url);
    const req = request(
      {
        protocol: "https:",
        hostname: normalizeHost(target.hostname),
        servername: normalizeHost(target.hostname),
        port: 443,
        path: `${target.pathname}${target.search}`,
        method: "GET",
        headers: { "User-Agent": userAgent, Accept: accept, "Accept-Encoding": "identity" },
        lookup: guardedLookup(lookup),
        timeout: timeoutMs,
      },
      (res) => {
        const status = res.statusCode ?? 0;
        if (status >= 300 && status < 400) {
          res.resume();
          const location = res.headers.location;
          return location ? resolve({ redirect: String(location) }) : resolve({ status, contentType: "", body: "", truncated: false });
        }
        const chunks = [];
        let size = 0;
        let truncated = false;
        res.on("data", (chunk) => {
          if (truncated) return;
          const remaining = maxBytes - size;
          if (chunk.length >= remaining) {
            chunks.push(chunk.subarray(0, remaining));
            size = maxBytes;
            truncated = true;
            res.destroy();
            resolve({ status, contentType: String(res.headers["content-type"] ?? ""), body: Buffer.concat(chunks).toString("utf8"), truncated });
            return;
          }
          chunks.push(chunk);
          size += chunk.length;
        });
        res.on("end", () => {
          if (!truncated) resolve({ status, contentType: String(res.headers["content-type"] ?? ""), body: Buffer.concat(chunks).toString("utf8"), truncated });
        });
        res.on("error", (error) => (truncated ? null : reject(error)));
      }
    );
    const timer = setTimeout(() => req.destroy(new Error("timeout")), timeoutMs);
    req.on("timeout", () => req.destroy(new Error("timeout")));
    req.on("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });
    req.on("close", () => clearTimeout(timer));
    req.end();
  });
}
