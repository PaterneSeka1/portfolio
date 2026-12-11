import { NextResponse } from "next/server"
import { getSession } from "@/server/auth/current-user"
import { exchangeCode, getOAuthConfig } from "@/features/github/server/oauth"
import { safeEqual } from "@/server/security/crypto"
import { OAUTH_COOKIE, OAUTH_COOKIE_PATH, openOAuthState } from "@/features/github/server/oauth-state"
import { createGitHubClient } from "@/features/github/server/client"
import { fetchViewer } from "@/features/github/server/discovery"
import { saveAccountTokens } from "@/features/github/server/accounts"

export const dynamic = "force-dynamic"

function back(request, code) {
  const response = NextResponse.redirect(new URL(`/admin/parametres?github=${code}#github`, request.url))
  response.cookies.set(OAUTH_COOKIE, "", { path: OAUTH_COOKIE_PATH, maxAge: 0 })
  response.headers.set("Cache-Control", "no-store")
  return response
}

/** GitHub redirects here after authorisation: state + PKCE + admin session are all required. */
export async function GET(request) {
  const session = await getSession()
  if (!session) return NextResponse.redirect(new URL("/admin/login?next=/admin/parametres", request.url))

  const url = new URL(request.url)
  const code = url.searchParams.get("code")
  const state = url.searchParams.get("state")
  if (url.searchParams.get("error")) return back(request, "denied")

  const saved = await openOAuthState(request.cookies.get(OAUTH_COOKIE)?.value)
  if (!saved || !state || !safeEqual(saved.state, state) || saved.adminId !== String(session.id)) return back(request, "invalid_state")
  if (!code || code.length > 200) return back(request, "invalid_code")

  try {
    const tokens = await exchangeCode({ code, codeVerifier: saved.verifier }, getOAuthConfig())
    const client = createGitHubClient({ token: tokens.accessToken })
    const identity = await fetchViewer(client)
    await saveAccountTokens({ identity, authType: "app_user", tokens, permissions: tokens.scope ? { scope: tokens.scope } : null })
    return back(request, "connected")
  } catch (error) {
    // Never log the code or a token: only the error class.
    console.error("[github-oauth] callback failed:", error?.code ?? error?.name ?? "unknown")
    return back(request, "exchange_failed")
  }
}
