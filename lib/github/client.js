/**
 * Minimal GitHub HTTP client (REST + GraphQL), server side only.
 *
 * - Retries network errors and 5xx with exponential backoff.
 * - Honours primary (x-ratelimit-*) and secondary (retry-after) rate limits:
 *   waits when the wait is short, otherwise throws a RateLimitError carrying
 *   the reset time so the sync can stop cleanly and resume later.
 * - Conditional requests (If-None-Match): a 304 returns { notModified: true }.
 * - Follows Link headers for REST pagination.
 * The token is never logged nor included in error messages.
 */

export const GITHUB_API = (process.env.GITHUB_API_BASE_URL || "https://api.github.com").replace(/\/$/, "");
const API_VERSION = "2022-11-28";
const USER_AGENT = "portfolio-github-sync";

export class GitHubError extends Error {
  constructor(message, { status, code, retryAt } = {}) {
    super(message);
    this.name = "GitHubError";
    this.status = status;
    this.code = code;
    this.retryAt = retryAt;
  }
}

export class RateLimitError extends GitHubError {
  constructor(retryAt) {
    super("Quota de l'API GitHub atteint : la synchronisation reprendra automatiquement plus tard.", {
      status: 403,
      code: "rate_limited",
      retryAt,
    });
    this.name = "RateLimitError";
  }
}

export class AuthError extends GitHubError {
  constructor(message = "Jeton GitHub refusé (expiré ou révoqué) : reconnectez le compte.") {
    super(message, { status: 401, code: "unauthorized" });
    this.name = "AuthError";
  }
}

const defaultSleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Resolves a path or absolute URL against the API base and checks that it
 * stays on the same origin and under the base path (audit S07). A prefix test
 * would accept "https://api.github.com.attacker.example/…".
 * @returns {string | null}
 */
export function resolveApiUrl(pathOrUrl, baseUrl) {
  let base;
  let target;
  try {
    base = new URL(baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`);
    target = /^https?:\/\//i.test(pathOrUrl) ? new URL(pathOrUrl) : new URL(String(pathOrUrl).replace(/^\/+/, ""), base);
  } catch {
    return null;
  }
  if (target.username || target.password) return null;
  if (target.origin !== base.origin) return null;
  if (!target.pathname.startsWith(base.pathname)) return null;
  return target.toString();
}

/** Parses `<url>; rel="next", <url>; rel="last"` into { next, last }. */
export function parseLinkHeader(header) {
  const links = {};
  if (!header) return links;
  for (const part of header.split(",")) {
    const match = part.match(/<([^>]+)>\s*;\s*rel="([^"]+)"/);
    if (match) links[match[2]] = match[1];
  }
  return links;
}

/**
 * @param {{ token: string, fetch?: typeof fetch, sleep?: (ms:number)=>Promise<void>,
 *           maxRetries?: number, maxWaitMs?: number, baseUrl?: string, now?: () => number }} options
 */
export function createGitHubClient({
  token,
  fetch: fetchImpl = globalThis.fetch,
  sleep = defaultSleep,
  maxRetries = 3,
  maxWaitMs = 20_000,
  baseUrl = GITHUB_API,
  now = () => Date.now(),
  requestTimeoutMs = 20_000,
  signal: clientSignal = null,
} = {}) {
  const stats = { requests: 0, notModified: 0, remaining: null, resetAt: null };

  async function request(pathOrUrl, { method = "GET", body, etag, accept, allow404 = false, signal = clientSignal } = {}) {
    const url = resolveApiUrl(pathOrUrl, baseUrl);
    if (!url) throw new GitHubError("URL GitHub inattendue.", { code: "bad_url" });

    const headers = {
      Accept: accept ?? "application/vnd.github+json",
      "X-GitHub-Api-Version": API_VERSION,
      "User-Agent": USER_AGENT,
    };
    if (token) headers.Authorization = `Bearer ${token}`;
    if (etag) headers["If-None-Match"] = etag;
    if (body) headers["Content-Type"] = "application/json";

    for (let attempt = 0; ; attempt += 1) {
      if (signal?.aborted) throw new GitHubError("Requête GitHub annulée.", { code: "aborted", status: 0 });
      let response;
      // Each request is bounded: a stalled answer cannot exceed the slice budget.
      const timeout = AbortSignal.timeout(requestTimeoutMs);
      const combined = signal ? AbortSignal.any([signal, timeout]) : timeout;
      try {
        stats.requests += 1;
        // Redirects are not followed blindly: Authorization must never reach another origin.
        response = await fetchImpl(url, { method, headers, body: body ? JSON.stringify(body) : undefined, cache: "no-store", signal: combined, redirect: "manual" });
      } catch (error) {
        if (signal?.aborted) throw new GitHubError("Requête GitHub annulée.", { code: "aborted", status: 0 });
        if (attempt >= maxRetries) {
          throw new GitHubError("GitHub est injoignable (erreur réseau).", { code: "network", status: 0, cause: error });
        }
        await sleep(backoff(attempt));
        continue;
      }

      const remaining = response.headers.get("x-ratelimit-remaining");
      const reset = response.headers.get("x-ratelimit-reset");
      if (remaining !== null) stats.remaining = Number(remaining);
      if (reset !== null) stats.resetAt = Number(reset) * 1000;

      if (response.status >= 300 && response.status < 400 && response.status !== 304) {
        const location = response.headers.get("location");
        const next = location ? resolveApiUrl(new URL(location, url).toString(), baseUrl) : null;
        if (!next) throw new GitHubError("Redirection GitHub vers une autre origine refusée.", { code: "bad_redirect", status: response.status });
        return request(next, { method, body, etag, accept, allow404, signal });
      }
      if (response.status === 304) {
        stats.notModified += 1;
        return { notModified: true, status: 304, headers: response.headers, data: null };
      }
      if (response.ok) {
        const data = response.status === 204 ? null : await readBody(response);
        return { status: response.status, headers: response.headers, data, etag: response.headers.get("etag") };
      }
      if (response.status === 404 && allow404) return { status: 404, headers: response.headers, data: null };
      if (response.status === 401) throw new AuthError();

      // Rate limits: primary (remaining = 0) or secondary (retry-after / 429 / 403 abuse message).
      const retryAfter = response.headers.get("retry-after");
      const isPrimary = (response.status === 403 || response.status === 429) && remaining === "0";
      const isSecondary = response.status === 429 || (response.status === 403 && retryAfter !== null);
      if (isPrimary || isSecondary) {
        const waitMs = retryAfter !== null ? Number(retryAfter) * 1000 : Math.max(0, Number(reset) * 1000 - now()) + 1000;
        if (attempt < maxRetries && waitMs <= maxWaitMs) {
          await sleep(Math.max(waitMs, backoff(attempt)));
          continue;
        }
        throw new RateLimitError(now() + waitMs);
      }

      if (response.status >= 500 && attempt < maxRetries) {
        await sleep(backoff(attempt));
        continue;
      }

      const payload = await readBody(response).catch(() => null);
      const detail = typeof payload?.message === "string" ? payload.message.slice(0, 160) : "";
      if (response.status === 403) {
        throw new GitHubError(`Accès refusé par GitHub${detail ? ` : ${detail}` : ""}. Vérifiez les permissions accordées.`, {
          status: 403,
          code: "forbidden",
        });
      }
      throw new GitHubError(`Erreur GitHub ${response.status}${detail ? ` : ${detail}` : ""}.`, { status: response.status, code: "http" });
    }
  }

  /** All pages of a REST list endpoint (bounded by maxPages). */
  async function paginate(path, { maxPages = 20, startUrl } = {}) {
    const items = [];
    let url = startUrl ?? path;
    let pages = 0;
    while (url && pages < maxPages) {
      const result = await request(url);
      const data = Array.isArray(result.data) ? result.data : result.data?.items ?? result.data?.repositories ?? [];
      items.push(...data);
      url = parseLinkHeader(result.headers.get("link")).next ?? null;
      pages += 1;
    }
    return { items, nextUrl: url };
  }

  async function graphql(query, variables = {}) {
    const result = await request("/graphql", { method: "POST", body: { query, variables } });
    const errors = result.data?.errors;
    if (errors?.length) {
      const rateLimited = errors.some((error) => error.type === "RATE_LIMITED");
      if (rateLimited) throw new RateLimitError(stats.resetAt ?? now() + 60 * 60 * 1000);
      // Partial data is normal (e.g. a private repository the token cannot see): keep it.
      if (!result.data?.data) {
        throw new GitHubError(`Requête GraphQL refusée : ${String(errors[0]?.message ?? "erreur inconnue").slice(0, 160)}`, {
          code: "graphql",
        });
      }
    }
    return { data: result.data?.data ?? null, errors: errors ?? [] };
  }

  return { request, paginate, graphql, stats };
}

function backoff(attempt) {
  return Math.min(8000, 500 * 2 ** attempt) + Math.floor(Math.random() * 250);
}

export async function readBody(response) {
  const type = response.headers.get("content-type") ?? "";
  // Raw media types (README, manifests) are announced as "application/vnd.github.raw+json"
  // but carry the file itself (Markdown, TOML…): always text, never parsed.
  if (!type.includes("json") || type.includes(".raw")) return response.text();
  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}
