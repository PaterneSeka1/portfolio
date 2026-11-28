import { notFound } from "next/navigation"
import { prisma } from "../../../../../../lib/prisma"
import PreviewFrame from "./PreviewFrame"

export const dynamic = "force-dynamic"
export const metadata = { title: "Aperçu — PS Admin" }

/**
 * Private preview inside the administration (and therefore inside the PWA
 * scope): the public page is shown in a same-origin frame with ?preview=1,
 * which only renders drafts for a signed-in admin. The public routes stay
 * outside the PWA scope; an explicit "open in the browser" link is offered.
 */
export default async function ProjectPreviewPage({ params }) {
  const { id } = await params
  const project = await prisma.project.findUnique({ where: { id }, select: { id: true, slug: true, title: true, status: true } })
  if (!project) notFound()
  return <PreviewFrame id={project.id} slug={project.slug} title={project.title} status={project.status} />
}
