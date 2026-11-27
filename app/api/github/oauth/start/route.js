import { NextResponse } from "next/server"
import { getSession } from "../../../../../lib/auth/current-user"
import { buildAuthorizeUrl, getOAuthConfig } from "../../../../../lib/github/oauth"
import { createPkcePair, hasEncryptionKey, randomToken } from "../../../../../lib/github/crypto"
import { OAUTH_COOKIE, oauthCookieOptions, sealOAuthState } from "../../../../../lib/github/oauth-state"

export const dynamic = "force-dynamic"

const back = (request, code) => NextResponse.redirect(new URL(`/admin/parametres?github=${code}#github`, request.url))

/** Starts the GitHub App user authorisation (admin only). */
export async function GET(request) {
  const session = await getSession()
  if (!session) return NextResponse.redirect(new URL("/admin/login?next=/admin/parametres", request.url))

  const config = getOAuthConfig()
  if (!config.configured) return back(request, "not_configured")
  if (!hasEncryptionKey()) return back(request, "no_key")

  const state = randomToken()
  const { verifier, challenge } = createPkcePair()
  const response = NextResponse.redirect(buildAuthorizeUrl({ clientId: config.clientId, redirectUri: config.redirectUri, state, codeChallenge: challenge }))
  response.cookies.set(OAUTH_COOKIE, await sealOAuthState({ state, verifier, adminId: session.id }), oauthCookieOptions)
  response.headers.set("Cache-Control", "no-store")
  return response
}
