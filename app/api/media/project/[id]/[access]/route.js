import { prisma } from "../../../../../../lib/prisma"
import { readPrivateFile, sniffType } from "../../../../../../lib/storage"
import { verifyPreviewToken } from "../../../../../../lib/media-access"
import { getSession } from "../../../../../../lib/auth/current-user"

export const dynamic = "force-dynamic"

const notFound = () => new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } })

/**
 * Private project screenshot. Public only while its project is published and
 * shows its screenshots; otherwise the admin session or a signed preview
 * token is required. Unpublishing makes the URL answer 404 immediately
 * (CDN copies expire after s-maxage).
 */
export async function GET(request, { params }) {
  const { id, access } = await params
  if (!/^[a-z0-9]{10,40}$/i.test(id)) return notFound()

  const image = await prisma.projectImage.findUnique({
    where: { id },
    select: { url: true, private: true, isLive: true, project: { select: { status: true, showScreenshots: true } } },
  })
  if (!image?.private) return notFound()

  // A row prepared for a pending revision (isLive = false) is never public.
  const isPublic = image.isLive && image.project.status === "published" && image.project.showScreenshots
  let allowed = isPublic && access === "p"
  if (!allowed && access !== "p") allowed = verifyPreviewToken(id, access)
  if (!allowed) allowed = Boolean(await getSession())
  if (!allowed) return notFound()

  const file = await readPrivateFile(image.url)
  if (!file) return notFound()
  const type = sniffType(file)
  if (!type || !type.startsWith("image/") || type === "image/svg+xml") return notFound()

  return new Response(file, {
    headers: {
      "Content-Type": type,
      "Content-Length": String(file.length),
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'",
      ...(isPublic && access === "p"
        ? { "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=60" }
        : { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" }),
    },
  })
}
