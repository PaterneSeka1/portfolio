"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  Archive,
  ArchiveRestore,
  ArrowDown,
  ArrowUp,
  Eye,
  FileEdit,
  FolderKanban,
  ImageOff,
  Lock,
  Plus,
  Search,
  Send,
  Star,
  Trash2,
  Undo2,
} from "lucide-react"
import { Badge, Button, ButtonLink, Card, EmptyState, IconButton, cx, inputBase } from "../../_ui/primitives"
import { DropdownMenu, useAction, useConfirm } from "../../_ui/overlays"
import {
  deleteProjectAction,
  moveProjectAction,
  setProjectStatusAction,
  toggleFeaturedProjectAction,
} from "@/features/projects/actions/projects"
import { bulkProjectsAction } from "@/features/github/actions"
import { PROJECT_CATEGORIES } from "@/features/projects/domain/validation"
import { EDITORIAL_STATES, PROJECT_CONTEXTS, PROJECT_PARTICIPATIONS } from "@/features/projects/domain/editorial"
import { formatRelative } from "@/shared/format/admin"

const FILTERS = [
  { key: "tous", label: "Toutes", test: (p) => p.state !== "archived" },
  { key: "nouveaux", label: "Nouvelles", test: (p) => p.state === "new" },
  { key: "brouillons", label: "Brouillons", test: (p) => ["new", "to_complete", "ready"].includes(p.state) },
  { key: "publies", label: "Publiées", test: (p) => ["published", "changes"].includes(p.state) },
  { key: "avalider", label: "À valider", test: (p) => p.state === "changes" },
  { key: "captures", label: "Sans captures", test: (p) => p.imagesCount === 0 && p.state !== "archived" },
  { key: "avant", label: "Mises en avant", test: (p) => p.featured && p.state !== "archived" },
  { key: "archives", label: "Archivées", test: (p) => p.state === "archived" },
]

const SORTS = [
  { value: "order", label: "Ordre d'affichage" },
  { value: "recent", label: "Modifiées récemment" },
  { value: "title", label: "Titre (A → Z)" },
]

const PRIMARY_ACTION = {
  new: "Compléter",
  to_complete: "Continuer",
  ready: "Prévisualiser",
  published: "Modifier",
  changes: "Vérifier",
  archived: "Restaurer",
}

const categoryLabel = Object.fromEntries(PROJECT_CATEGORIES.map((c) => [c.value, c.label]))
const participationLabel = Object.fromEntries(PROJECT_PARTICIPATIONS.map((p) => [p.value, p.label]))
const PAGE_SIZE = 25

function StateBadge({ state }) {
  const meta = EDITORIAL_STATES[state] ?? EDITORIAL_STATES.to_complete
  return (
    <Badge tone={meta.tone} dot>
      {meta.label}
    </Badge>
  )
}

function Cover({ project }) {
  return (
    <span className="relative flex h-12 w-[72px] shrink-0 items-center justify-center overflow-hidden rounded-md border border-gray-200 bg-gray-50">
      {project.cover ? (
        // Admin thumbnails: private screenshots are served with a signed preview URL.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={project.cover} alt="" loading="lazy" className="h-full w-full object-cover object-top" />
      ) : (
        <ImageOff size={16} aria-hidden="true" className="text-navy/30" />
      )}
    </span>
  )
}

function PrimaryAction({ project, run }) {
  const label = PRIMARY_ACTION[project.state] ?? "Modifier"
  if (project.state === "ready") {
    return (
      <ButtonLink href={`/work/${project.slug}?preview=1`} external variant="secondary" size="sm">
        <Eye size={15} aria-hidden="true" />
        {label}
      </ButtonLink>
    )
  }
  if (project.state === "archived") {
    return (
      <Button variant="secondary" size="sm" onClick={() => run(() => setProjectStatusAction(project.id, "draft"), { success: "Réalisation restaurée en brouillon." })}>
        <ArchiveRestore size={15} aria-hidden="true" />
        {label}
      </Button>
    )
  }
  return (
    <ButtonLink href={`/admin/projets/${project.id}`} variant={project.state === "published" ? "ghost" : "secondary"} size="sm">
      <FileEdit size={15} aria-hidden="true" />
      {label}
    </ButtonLink>
  )
}

function ProjectActions({ project, index, total, canReorder, run, ask }) {
  const router = useRouter()
  const statusItems =
    project.status === "published"
      ? [{ key: "draft", label: "Dépublier (repasser en brouillon)", icon: Undo2, onSelect: () => run(() => setProjectStatusAction(project.id, "draft"), { success: "Réalisation retirée du site." }) }]
      : project.status === "draft"
        ? [{ key: "publish", label: "Publier", icon: Send, onSelect: () => run(() => setProjectStatusAction(project.id, "published"), { success: "Réalisation publiée." }) }]
        : []

  return (
    <div className="flex items-center justify-end gap-0.5">
      <IconButton
        icon={Star}
        tone={project.featured ? "active" : "default"}
        label={project.featured ? `Ne plus mettre en avant « ${project.title} »` : `Mettre en avant « ${project.title} »`}
        aria-pressed={project.featured}
        onClick={() =>
          run(() => toggleFeaturedProjectAction(project.id), {
            success: project.featured ? "Retirée de la mise en avant." : "Mise en avant sur l'accueil.",
          })
        }
      />
      {canReorder && (
        <>
          <IconButton icon={ArrowUp} label={`Monter « ${project.title} »`} disabled={index === 0} onClick={() => run(() => moveProjectAction(project.id, "up"))} />
          <IconButton icon={ArrowDown} label={`Descendre « ${project.title} »`} disabled={index === total - 1} onClick={() => run(() => moveProjectAction(project.id, "down"))} />
        </>
      )}
      <DropdownMenu
        label={`Actions pour « ${project.title} »`}
        items={[
          { key: "edit", label: "Modifier", icon: FileEdit, onSelect: () => router.push(`/admin/projets/${project.id}`) },
          { key: "preview", label: "Aperçu", icon: Eye, onSelect: () => router.push(`/admin/projets/${project.id}/apercu`) },
          ...statusItems,
          project.status !== "archived" && {
            key: "archive",
            label: "Archiver (retirer du site)",
            icon: Archive,
            onSelect: () => run(() => setProjectStatusAction(project.id, "archived"), { success: "Réalisation archivée." }),
          },
          { key: "sep", separator: true },
          {
            key: "delete",
            label: "Supprimer",
            icon: Trash2,
            danger: true,
            onSelect: () =>
              ask({
                title: `Supprimer « ${project.title} » ?`,
                description:
                  "La réalisation, son étude de cas et ses captures seront supprimées définitivement. Les dépôts GitHub associés redeviennent des candidats. Pour la retirer du site sans la perdre, archivez-la plutôt.",
                confirmLabel: "Supprimer définitivement",
                onConfirm: () => run(() => deleteProjectAction(project.id), { success: "Réalisation supprimée." }),
              }),
          },
        ]}
      />
    </div>
  )
}

function Meta({ project }) {
  return (
    <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-navy/65">
      <span>{categoryLabel[project.category]}</span>
      {project.participation && <span>· {participationLabel[project.participation]}</span>}
      {project.technologies.length > 0 && <span className="truncate">· {project.technologies.slice(0, 3).join(", ")}</span>}
      {project.owners.length > 0 && <span>· {project.owners.join(", ")}</span>}
    </span>
  )
}

export default function ProjectsList({ projects, initialFilter }) {
  const [filter, setFilter] = useState(FILTERS.some((f) => f.key === initialFilter) ? initialFilter : "tous")
  const [query, setQuery] = useState("")
  const [category, setCategory] = useState("")
  const [context, setContext] = useState("")
  const [participation, setParticipation] = useState("")
  const [owner, setOwner] = useState("")
  const [sort, setSort] = useState("order")
  const [page, setPage] = useState(0)
  const [selected, setSelected] = useState(() => new Set())
  const { run, pending } = useAction()
  const { ask, dialog } = useConfirm()

  const owners = useMemo(() => [...new Set(projects.flatMap((p) => p.owners))].sort(), [projects])
  const counts = useMemo(() => Object.fromEntries(FILTERS.map((f) => [f.key, projects.filter(f.test).length])), [projects])
  const term = query.trim().toLowerCase()
  const filtered = projects.filter(
    (p) =>
      FILTERS.find((f) => f.key === filter).test(p) &&
      (!term || `${p.title} ${p.headline} ${p.slug} ${p.technologies.join(" ")}`.toLowerCase().includes(term)) &&
      (!category || p.category === category) &&
      (!context || p.contexts.includes(context)) &&
      (!participation || p.participation === participation) &&
      (!owner || p.owners.includes(owner))
  )
  const sorted =
    sort === "recent"
      ? [...filtered].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      : sort === "title"
        ? [...filtered].sort((a, b) => a.title.localeCompare(b.title, "fr"))
        : filtered
  const pages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE))
  const current = Math.min(page, pages - 1)
  const visible = sorted.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE)
  const narrowed = Boolean(term || category || context || participation || owner)
  // Reordering only makes sense on the full list in display order.
  const canReorder = filter === "tous" && !narrowed && sort === "order"

  const selectFilter = (key) => {
    setFilter(key)
    setPage(0)
    setSelected(new Set())
    const url = new URL(window.location.href)
    if (key === "tous") url.searchParams.delete("filtre")
    else url.searchParams.set("filtre", key)
    window.history.replaceState(null, "", url)
  }
  const toggle = (id) =>
    setSelected((previous) => {
      const next = new Set(previous)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  const bulk = (operation, success) =>
    run(() => bulkProjectsAction([...selected], operation), { success, onDone: () => setSelected(new Set()) })

  if (projects.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={FolderKanban}
          title="Aucune réalisation pour l'instant"
          text="Synchronisez GitHub pour détecter vos projets, ou créez une réalisation à la main."
          action={
            <ButtonLink href="/admin/projets/nouveau" variant="primary">
              <Plus size={16} aria-hidden="true" />
              Créer une réalisation
            </ButtonLink>
          }
        />
      </Card>
    )
  }

  const selectClass = cx(inputBase, "mt-1 h-9 py-1.5 text-base sm:text-sm")

  return (
    <>
      <div className="mb-3 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div role="tablist" aria-label="Filtrer les réalisations" className="-mx-4 flex min-w-0 gap-1 overflow-x-auto px-4 pb-1 lg:mx-0 lg:px-0 lg:pb-0">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              role="tab"
              aria-selected={filter === f.key}
              onClick={() => selectFilter(f.key)}
              className={cx(
                "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3 text-sm font-medium transition-colors",
                filter === f.key ? "bg-navy text-white" : "text-navy/65 hover:bg-white hover:text-navy"
              )}
            >
              {f.label}
              <span className={cx("rounded-full px-1.5 text-xs", filter === f.key ? "bg-white/20" : "bg-navy/5")}>{counts[f.key]}</span>
            </button>
          ))}
        </div>
        <div className="relative lg:w-72 lg:shrink-0">
          <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-navy/40" />
          <label htmlFor="project-search" className="sr-only">
            Rechercher une réalisation
          </label>
          <input
            id="project-search"
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setPage(0)
            }}
            placeholder="Titre, slug, technologie…"
            className={cx(inputBase, "h-10 py-2 pl-9")}
          />
        </div>
      </div>

      <details className="mb-4" open={narrowed || sort !== "order"}>
        <summary className="cursor-pointer text-sm font-medium text-navy/65 hover:text-navy">Filtres et tri</summary>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          <label className="text-xs text-navy/70">
            Catégorie
            <select value={category} onChange={(e) => setCategory(e.target.value)} className={selectClass}>
              <option value="">Toutes</option>
              {PROJECT_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs text-navy/70">
            Contexte
            <select value={context} onChange={(e) => setContext(e.target.value)} className={selectClass}>
              <option value="">Tous</option>
              {PROJECT_CONTEXTS.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs text-navy/70">
            Participation
            <select value={participation} onChange={(e) => setParticipation(e.target.value)} className={selectClass}>
              <option value="">Toutes</option>
              {PROJECT_PARTICIPATIONS.filter((p) => p.value).map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs text-navy/70">
            Propriétaire / organisation
            <select value={owner} onChange={(e) => setOwner(e.target.value)} className={selectClass} disabled={!owners.length}>
              <option value="">Tous</option>
              {owners.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs text-navy/70">
            Tri
            <select value={sort} onChange={(e) => setSort(e.target.value)} className={selectClass}>
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </details>

      {selected.size > 0 && (
        <div role="region" aria-label="Actions groupées" className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-accent/25 bg-accent/5 px-3 py-2 text-sm">
          <span className="font-medium text-navy">
            {selected.size} sélectionnée{selected.size > 1 ? "s" : ""}
          </span>
          <Button variant="ghost" size="sm" onClick={() => bulk("feature", "Mises en avant.")}>
            Mettre en avant
          </Button>
          <Button variant="ghost" size="sm" onClick={() => bulk("unfeature", "Retirées de la mise en avant.")}>
            Retirer de la mise en avant
          </Button>
          <Button variant="ghost" size="sm" onClick={() => bulk("draft", "Repassées en brouillon.")}>
            Repasser en brouillon
          </Button>
          <Button variant="ghost" size="sm" onClick={() => bulk("archive", "Archivées.")}>
            Archiver
          </Button>
          <span className="text-xs text-navy/65">La publication se fait projet par projet, après vérification.</span>
          <Button variant="ghost" size="sm" className="ml-auto" onClick={() => setSelected(new Set())}>
            Annuler
          </Button>
        </div>
      )}

      <Card className={cx("overflow-visible transition-opacity", pending && "opacity-70")} aria-busy={pending}>
        {visible.length === 0 ? (
          <EmptyState
            icon={Search}
            title={narrowed ? "Aucun résultat" : "Rien dans cette catégorie"}
            text={narrowed ? "Aucune réalisation ne correspond à ces critères." : "Changez de filtre pour voir les autres réalisations."}
          />
        ) : (
          <ul className="divide-y divide-gray-100">
            {visible.map((project, index) => (
              <li key={project.id} className="flex flex-col gap-3 px-4 py-3 hover:bg-gray-50/70 sm:flex-row sm:items-center sm:px-5">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  {/* The label pads the box to a 36px touch target. */}
                  <label className="-m-2 inline-flex shrink-0 cursor-pointer p-2">
                    <input
                      type="checkbox"
                      aria-label={`Sélectionner « ${project.title} »`}
                      checked={selected.has(project.id)}
                      onChange={() => toggle(project.id)}
                      className="h-5 w-5 rounded border-gray-300 accent-accent"
                    />
                  </label>
                  <Cover project={project} />
                  <Link href={`/admin/projets/${project.id}`} className="group min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 font-medium text-navy group-hover:text-accent">
                      {project.visibility === "private" && <Lock size={13} aria-label="Projet privé" className="shrink-0 text-navy/40" />}
                      <span className="truncate">{project.title}</span>
                      {project.featured && <Star size={13} aria-label="Mise en avant" className="shrink-0 fill-accent text-accent" />}
                      {project.heroRank && <Badge tone="accent">Hero {project.heroRank}</Badge>}
                    </span>
                    <Meta project={project} />
                    {project.reviewReason && <span className="mt-1 block text-xs text-amber-700">{project.reviewReason}</span>}
                  </Link>
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                  <StateBadge state={project.state} />
                  {project.githubChanges > 0 && (
                    <Badge tone="info">
                      {project.githubChanges} changement{project.githubChanges > 1 ? "s" : ""} GitHub
                    </Badge>
                  )}
                  <span className="hidden text-xs text-navy/65 xl:inline">{formatRelative(project.updatedAt)}</span>
                  <PrimaryAction project={project} run={run} />
                  <ProjectActions project={project} index={index + current * PAGE_SIZE} total={sorted.length} canReorder={canReorder} run={run} ask={ask} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {pages > 1 && (
        <nav aria-label="Pagination" className="mt-4 flex items-center justify-between text-sm text-navy/65">
          <Button variant="ghost" size="sm" disabled={current === 0} onClick={() => setPage(current - 1)}>
            Précédent
          </Button>
          <span>
            Page {current + 1} sur {pages}
          </span>
          <Button variant="ghost" size="sm" disabled={current >= pages - 1} onClick={() => setPage(current + 1)}>
            Suivant
          </Button>
        </nav>
      )}
      {dialog}
    </>
  )
}
