import Link from "next/link"
import { Plus } from "lucide-react"
import { getAllProjectsAdmin } from "@/features/projects/server/db"
import { getDiscoveries } from "@/features/github/server/db"
import { prisma } from "@/server/db/prisma"
import { editorialState } from "@/features/projects/domain/editorial"
import { imageUrl } from "@/features/media/server/access"
import { ButtonLink, PageHeader, cx } from "../../_ui/primitives"
import GitHubSyncButton from "../../_ui/GitHubSyncButton"
import ProjectsList from "./ProjectsList"
import DiscoveryCenter from "./DiscoveryCenter"
import HeroManager from "./HeroManager"

export const dynamic = "force-dynamic"
// Creating a project from GitHub reads the repository and asks the AI to write it.
export const maxDuration = 60
export const metadata = { title: "Réalisations — Administration" }

const VIEWS = [
  { key: "realisations", label: "Réalisations" },
  { key: "detectes", label: "Détectés sur GitHub" },
  { key: "avant", label: "Mise en avant" },
]

const STATUS_LABEL = { draft: "Brouillon", published: "Publiée", archived: "Archivée" }

function toListItem(project) {
  const cover = project.images[0]
  const githubChanges = project.repositories.reduce((sum, link) => sum + (Array.isArray(link.repository.discovery?.changes) ? link.repository.discovery.changes.length : 0), 0)
  return {
    id: project.id,
    slug: project.slug,
    title: project.title,
    headline: project.caseStudy?.headline ?? "",
    category: project.category,
    visibility: project.visibility,
    status: project.status,
    featured: project.featured,
    heroRank: project.heroRank,
    updatedAt: project.updatedAt.toISOString(),
    technologies: project.technologies,
    contexts: project.contexts,
    participation: project.participation,
    owners: [...new Set(project.repositories.map((link) => link.repository.ownerLogin))],
    reviewReason: project.reviewReason,
    githubChanges,
    imagesCount: project._count.images,
    cover: cover ? imageUrl(cover, { preview: true }) : null,
    state: editorialState({
      ...project,
      imagesCount: project._count.images,
      pendingRevision: project.pendingRevisionAt ? {} : null,
      pendingChanges: githubChanges > 0,
    }),
  }
}

export default async function AdminProjectsPage({ searchParams }) {
  const query = await searchParams
  const view = VIEWS.some((v) => v.key === query.vue) ? query.vue : "realisations"
  const [projects, pendingDiscoveries, hasAccount] = await Promise.all([
    getAllProjectsAdmin(),
    prisma.projectDiscovery.count({ where: { state: "new" } }),
    prisma.gitHubAccount.count({ where: { status: "active" } }),
  ])
  const items = projects.map(toListItem)

  let content
  if (view === "detectes") {
    const { items: discoveries, groups } = await getDiscoveries()
    content = (
      <DiscoveryCenter
        items={discoveries}
        groups={groups}
        hasAccount={hasAccount > 0}
        projects={items.filter((p) => p.status !== "archived").map((p) => ({ id: p.id, title: p.title, statusLabel: STATUS_LABEL[p.status] }))}
      />
    )
  } else if (view === "avant") {
    const ranked = items.filter((p) => p.heroRank).sort((a, b) => a.heroRank - b.heroRank)
    content = (
      <HeroManager
        projects={items.filter((p) => p.status !== "archived").map((p) => ({ id: p.id, title: p.title, status: p.status, cover: p.cover }))}
        initial={ranked.map((p) => p.id)}
      />
    )
  } else {
    content = <ProjectsList projects={items} initialFilter={typeof query.filtre === "string" ? query.filtre : "tous"} />
  }

  return (
    <>
      <PageHeader
        title="Réalisations"
        description="Projets présentés sur le site et projets détectés sur GitHub. Rien n'est publié sans votre validation."
        actions={
          <>
            {hasAccount > 0 && <GitHubSyncButton />}
            <ButtonLink href="/admin/projets/nouveau" variant="primary">
              <Plus size={16} aria-hidden="true" />
              Nouvelle réalisation
            </ButtonLink>
          </>
        }
      />
      <nav aria-label="Vues des réalisations" className="mb-5 border-b border-gray-200">
        <ul className="-mb-px flex gap-4 overflow-x-auto">
          {VIEWS.map((v) => (
            <li key={v.key}>
              <Link
                href={v.key === "realisations" ? "/admin/projets" : `/admin/projets?vue=${v.key}`}
                aria-current={view === v.key ? "page" : undefined}
                className={cx(
                  "inline-flex items-center gap-2 border-b-2 px-1 pb-2.5 text-sm font-medium whitespace-nowrap transition-colors",
                  view === v.key ? "border-accent text-navy" : "border-transparent text-navy/70 hover:text-navy"
                )}
              >
                {v.label}
                {v.key === "detectes" && pendingDiscoveries > 0 && (
                  <span className="rounded-full bg-accent px-1.5 text-xs font-semibold text-white">{pendingDiscoveries}</span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {content}
    </>
  )
}
