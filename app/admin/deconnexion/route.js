import { endSessionResponse, isSameOriginRequest } from "../../../lib/auth/logout"

export const dynamic = "force-dynamic"

/**
 * Logout through a native form POST: a full page navigation, so the client
 * router cache (private RSC payloads) is discarded and the back button cannot
 * show a private page again. Server data and public resources are untouched.
 */
export function POST(request) {
  if (!isSameOriginRequest(request)) return new Response("Forbidden", { status: 403 })
  return endSessionResponse(request, "?logout=1")
}

/** A GET (prefetch, typed URL) never logs out: back to the admin. */
export function GET(request) {
  return Response.redirect(new URL("/admin", request.url), 303)
}
