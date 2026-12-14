import { notFound } from "next/navigation"
import { Eye, ExternalLink } from "lucide-react"
import { getProjectAdmin } from "@/features/projects/server/db"
import { getAllSkills } from "@/features/content/server/skills"
import { prisma } from "@/server/db/prisma"
import { imageUrl } from "@/features/media/server/access"
import { hasPendingChanges, publicationCheck, withPendingRevision } from "@/features/projects/domain/editorial"
import { isGroqConfigured } from "@/features/ai/server/groq"
import { ButtonLink, PageHeader } from "../../../_ui/primitives"
import ProjectEditor from "../ProjectEditor"
import ProjectMedia from "../ProjectMedia"
import ProjectRepositories from "../ProjectRepositories"

export const dynamic = "force-dynamic"
// Reading the repository and the AI writing can take a few dozen seconds.
export const maxDuration = 60

export async function generateMetadata({ params }) {
  const { id } = await params
  const project = await getProjectAdmin(id)
  return { title: `${project?.title ?? "Réalisation"} — Administration` }
}

const LIBRARY_TYPES = ["image/png", "image/jpeg", "image/webp"]

export default async function EditProjectPage({ params, searchParams }) {
  const [{ id }, query] = await Promise.all([params, searchParams])
  const [live, skills, library] = await Promise.all([
    getProjectAdmin(id),
    getAllSkills(),
    prisma.media.findMany({ where: { type: { in: LIBRARY_TYPES } }, orderBy: { createdAt: "desc" }, take: 60, select: { id: true, url: true, alt: true } }),
  ])
  if (!live) notFound()

  // The editor works on the pending revision when the project is published and has one.
  const project = withPendingRevision(live)
  const privateRepoUrls = live.repositories.filter((link) => link.repository.isPrivate).map((link) => link.repository.htmlUrl)
  const check = publicationCheck({
    ...project,
    imagesCount: project.images.length,
    privateRepoUrls,
    privateRepository: privateRepoUrls.length > 0,
    disclosureConfirmedAt: live.disclosureConfirmedAt,
  })
  const editable = { ...project }
  delete editable.pendingRevision
  delete editable.previousRevision
  delete editable.pendingImages
  delete editable.repositories
  delete editable.images

  return (
    <>
      <PageHeader
        breadcrumb={[{ label: "Réalisations", href: "/admin/projets" }, { label: live.title }]}
        title={project.title}
        description={project.caseStudy?.headline || null}
        actions={
          // Phones: the action bar of the editor already offers "Aperçu" (saved first).
          <span className="hidden flex-wrap gap-2 lg:flex">
            <ButtonLink href={`/admin/projets/${live.id}/apercu`} variant="secondary" size="sm">
              <Eye size={15} aria-hidden="true" />
              Aperçu
            </ButtonLink>
            {live.status === "published" && (
              <ButtonLink href={`/work/${live.slug}`} external variant="ghost" size="sm">
                <ExternalLink size={15} aria-hidden="true" />
                Voir en ligne
              </ButtonLink>
            )}
          </span>
        }
      />
      <ProjectEditor
        // Stable key: saving must not remount the form (it would drop the feedback of the action).
        // Changes made outside the form (discard, restore, applied suggestion) reload the page.
        key={live.id}
        project={JSON.parse(JSON.stringify(editable))}
        live={{
          pendingRevisionAt: hasPendingChanges(live) ? (live.pendingRevisionAt ?? live.updatedAt).toISOString() : null,
          revision: live.revision,
          hasPrevious: Boolean(live.previousRevision),
          reviewReason: live.reviewReason,
          aiFill: isGroqConfigured() && live.repositories.length > 0,
          autoAi: query.ai === "1",
        }}
        check={check}
        mediaCount={project.images.length}
        repositoryCount={live.repositories.length}
        suggestions={skills.map((skill) => ({ name: skill.name, category: skill.category }))}
        created={typeof query.created === "string" ? query.created : null}
        media={
          <ProjectMedia
            projectId={live.id}
            projectTitle={live.title}
            library={library}
            pending={live.status === "published"}
            images={project.images.map((image) => ({
              id: image.id,
              alt: image.alt,
              caption: image.caption,
              device: image.device,
              private: image.private,
              previewUrl: imageUrl(image, { preview: true }),
            }))}
          />
        }
        repositories={
          <ProjectRepositories
            projectId={live.id}
            publicGithubUrl={project.githubUrl}
            links={JSON.parse(
              JSON.stringify(
                live.repositories.map((link) => ({
                  id: link.id,
                  role: link.role,
                  isPrimary: link.isPrimary,
                  linkedBy: link.linkedBy,
                  repository: {
                    id: link.repository.id,
                    fullName: link.repository.fullName,
                    htmlUrl: link.repository.htmlUrl,
                    isPrivate: link.repository.isPrivate,
                    accessState: link.repository.accessState,
                    detectedStack: link.repository.detectedStack,
                    contributions: link.repository.contributions,
                    discovery: link.repository.discovery,
                  },
                }))
              )
            )}
          />
        }
      />
    </>
  )
}
