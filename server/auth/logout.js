import { SESSION_COOKIE } from "./session.js";

/** Paths of the admin guard that must work with any cookie state (proxy.js lets them through). */
export const SESSION_FREE_PATHS = ["/admin/session-terminee", "/admin/deconnexion"];

/**
 * Same-origin check for the logout POST (CSRF): the Origin header, when sent,
 * must match the host the request was addressed to.
 */
export function isSameOriginRequest(request) {
  const origin = request.headers.get("origin");
  if (!origin) return request.headers.get("sec-fetch-site") !== "cross-site";
  try {
    return new URL(origin).host === (request.headers.get("x-forwarded-host") ?? request.headers.get("host"));
  } catch {
    return false;
  }
}

/** Redirect (303: the browser follows with a GET) that also removes the session cookie. */
export function endSessionResponse(request, search) {
  const url = new URL(`/admin/login${search}`, request.url);
  const response = new Response(null, { status: 303, headers: { Location: url.pathname + url.search, "Cache-Control": "no-store" } });
  response.headers.append("Set-Cookie", `${SESSION_COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax${process.env.NODE_ENV === "production" ? "; Secure" : ""}`);
  return response;
}
