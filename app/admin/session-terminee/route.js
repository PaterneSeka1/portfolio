import { endSessionResponse } from "../../../lib/auth/logout"

export const dynamic = "force-dynamic"

/**
 * Reached when requireAdmin finds a revoked session (another device logged
 * everything out, password changed): the cookie still has a valid signature,
 * so it is removed here before showing the login.
 */
export function GET(request) {
  return endSessionResponse(request, "?expired=1")
}
