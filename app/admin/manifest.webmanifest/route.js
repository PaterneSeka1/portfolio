import { adminManifest } from "../../../lib/pwa/config"

/**
 * Manifest of the administration PWA only. Served at /admin/manifest.webmanifest
 * and referenced exclusively by app/admin/layout.jsx: public pages keep the
 * site manifest (app/manifest.js, display "browser", not an installable app).
 * Not behind the admin guard (proxy.js skips paths with a dot): browsers fetch
 * manifests without credentials.
 */
export const dynamic = "force-static"

export function GET() {
  return new Response(JSON.stringify(adminManifest()), {
    headers: {
      "Content-Type": "application/manifest+json; charset=utf-8",
      "Cache-Control": "public, max-age=0, must-revalidate",
      "X-Robots-Tag": "noindex",
    },
  })
}
