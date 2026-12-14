"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  Archive,
  CheckCircle2,
  ExternalLink,
  EyeOff,
  GitFork,
  Github,
  Layers,
  Link2,
  Lock,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
} from "lucide-react"
import { Badge, Button, Card, EmptyState, cx, inputBase } from "../../_ui/primitives"
import { Sheet, useAction } from "../../_ui/overlays"
import GitHubSyncButton from "../../_ui/GitHubSyncButton"
import {
  confirmDiscoveryAction,
  createProjectFromDiscoveriesAction,
  ignoreDiscoveriesAction,
  linkDiscoveriesToProjectAction,
  restoreDiscoveryAction,
} from "@/features/github/actions"
import { QUALIFICATIONS } from "@/features/github/domain/qualify"
import { humanizeRepoName } from "@/features/github/domain/prefill"
import { formatRelative } from "@/shared/format/admin"

const VIEWS = [
  { key: "new", label: "Nouveaux", test: (d) => d.state === "new" },
  { key: "candidate", label: "À confirmer", test: (d) => d.state === "candidate" && d.qualification !== "unproven" },
  { key: "access", label: "Accès sans contribution", test: (d) => d.state === "candidate" && d.qualification === "unproven" },
  { key: "ignored", label: "Ignorés", test: (d) => d.state === "ignored" },
]

const IGNORE_REASONS = ["Exercice ou test", "Dépôt temporaire ou vide", "Fork sans contribution", "Non pertinent", "Je ne souhaite pas le présenter"]

const year = (value) => (value ? new Date(value).getFullYear() : null)

function Period({ contributions }) {
  const windows = Object.entries(contributions).filter(([kind]) => !["owner", "access"].includes(kind))
  const firsts = windows.map(([, w]) => year(w.firstAt)).filter(Boolean)
  const lasts = windows.map(([, w]) => year(w.lastAt)).filter(Boolean)
  if (!firsts.length) return null
  const a = Math.min(...firsts)
  const b = Math.max(...lasts)
  return <span>{a === b ? a : `${a}–${b}`}</span>
}

function IgnoreMenu({ onIgnore }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="relative">
      <Button variant="ghost" size="sm" onClick={() => setOpen((value) => !value)} aria-expanded={open}>
        <EyeOff size={15} aria-hidden="true" />
        Ignorer
      </Button>
      {open && (
        <div role="menu" className="absolute right-0 z-30 mt-1 w-64 overflow-hidden rounded-lg border border-gray-200 bg-white py-1 shadow-lg">
          <p className="px-3 py-1.5 text-xs text-navy/65">Raison (restaurable à tout moment)</p>
          {IGNORE_REASONS.map((reason) => (
            <button
              key={reason}
              type="button"
              role="menuitem"
              className="block w-full px-3 py-2 text-left text-sm text-navy hover:bg-gray-50 focus:bg-gray-50 focus:outline-none"
              onClick={() => {
                setOpen(false)
                onIgnore(reason)
              }}
            >
              {reason}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function DiscoveryCard({ item, selected, onToggle, run, onLink }) {
  const repo = item.repository
  const meta = QUALIFICATIONS[item.qualification] ?? QUALIFICATIONS.unproven
  const ignored = item.state === "ignored"
  return (
    <li className={cx("px-4 py-4 sm:px-5", selected && "bg-accent/5")}>
      <div className="flex items-start gap-3">
        {!ignored && (
          <input
            type="checkbox"
            checked={selected}
            onChange={onToggle}
            aria-label={`Sélectionner ${repo.fullName}`}
            className="mt-0.5 h-5 w-5 shrink-0 rounded border-gray-300 accent-accent"
          />
        )}
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-navy">{humanizeRepoName(repo.name)}</span>
            <Badge tone={meta.tone}>{meta.label}</Badge>
            {repo.isPrivate && (
              <Badge tone="neutral">
                <Lock size={11} aria-hidden="true" /> Privé
              </Badge>
            )}
            {repo.isFork && (
              <Badge tone="neutral">
                <GitFork size={11} aria-hidden="true" /> Fork
              </Badge>
            )}
            {repo.isArchived && (
              <Badge tone="neutral">
                <Archive size={11} aria-hidden="true" /> Archivé
              </Badge>
            )}
            {item.confirmedAt && <Badge tone="info">Participation confirmée</Badge>}
          </p>
          <p className="mt-0.5 flex flex-wrap gap-x-2 text-xs text-navy/65">
            <span>{repo.fullName}</span>
            <Period contributions={repo.contributions} />
            {repo.pushedAt && <span>· modifié {formatRelative(repo.pushedAt)}</span>}
          </p>
          {(repo.description || repo.readmeExcerpt) && <p className="mt-2 line-clamp-2 text-sm text-navy/75">{repo.description || repo.readmeExcerpt}</p>}
          {repo.detectedStack.length > 0 && (
            <p className="mt-2 flex flex-wrap gap-1.5">
              {repo.detectedStack.slice(0, 6).map((tech) => (
                <span key={tech} className="rounded-md bg-navy/5 px-2 py-0.5 text-xs text-navy/70">
                  {tech}
                </span>
              ))}
            </p>
          )}
          {item.suggestedProject && !ignored && (
            <p className="mt-2 flex flex-wrap items-center gap-2 rounded-md bg-blue-50 px-3 py-2 text-sm text-blue-900">
              <Link2 size={15} aria-hidden="true" />
              Correspond peut-être à « {item.suggestedProject.title} » — à confirmer.
              <Button variant="ghost" size="sm" onClick={() => run(() => linkDiscoveriesToProjectAction([item.id], item.suggestedProject.id), { success: "Dépôt associé à la réalisation." })}>
                Associer
              </Button>
            </p>
          )}
          <details className="mt-2 text-sm">
            <summary className="cursor-pointer text-accent hover:text-navy">Pourquoi ce dépôt apparaît-il ?</summary>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-navy/70">
              {item.reasons.map((reason, index) => (
                <li key={index}>{reason.text}</li>
              ))}
            </ul>
            <a href={repo.htmlUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs text-navy/65 hover:text-navy">
              <Github size={13} aria-hidden="true" /> Voir sur GitHub (lien d&apos;administration, jamais publié automatiquement)
              <ExternalLink size={12} aria-hidden="true" />
            </a>
          </details>
          {ignored && item.ignoreReason && <p className="mt-1 text-xs text-navy/65">Ignoré : {item.ignoreReason}</p>}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 sm:pl-7">
        {ignored ? (
          <Button variant="secondary" size="sm" onClick={() => run(() => restoreDiscoveryAction(item.id), { success: "Candidat restauré." })}>
            <RotateCcw size={15} aria-hidden="true" />
            Restaurer
          </Button>
        ) : (
          <>
            {item.state === "candidate" ? (
              <Button variant="secondary" size="sm" onClick={() => run(() => confirmDiscoveryAction(item.id), { success: "Participation confirmée : déclaration manuelle enregistrée." })}>
                <CheckCircle2 size={15} aria-hidden="true" />
                Confirmer ma participation
              </Button>
            ) : (
              <Button variant="primary" size="sm" onClick={() => run(() => createProjectFromDiscoveriesAction([item.id], item.id), { refresh: false })}>
                <Plus size={15} aria-hidden="true" />
                Créer la fiche
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={() => onLink([item.id])}>
              <Link2 size={15} aria-hidden="true" />
              Associer à une réalisation
            </Button>
            <IgnoreMenu onIgnore={(reason) => run(() => ignoreDiscoveriesAction([item.id], reason), { success: "Ignoré : il ne réapparaîtra pas comme nouveau." })} />
          </>
        )}
      </div>
    </li>
  )
}

function LinkSheet({ open, onClose, projects, onPick }) {
  const [query, setQuery] = useState("")
  const term = query.trim().toLowerCase()
  const list = projects.filter((p) => !term || p.title.toLowerCase().includes(term))
  return (
    <Sheet open={open} onClose={onClose} title="Associer à une réalisation" description="Le contenu, les captures et l'adresse de la réalisation ne sont pas modifiés.">
      <label htmlFor="link-search" className="sr-only">
        Rechercher une réalisation
      </label>
      <input id="link-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Rechercher…" className={cx(inputBase, "mb-3")} />
      <ul className="divide-y divide-gray-100 rounded-lg border border-gray-200">
        {list.map((project) => (
          <li key={project.id}>
            <button type="button" onClick={() => onPick(project.id)} className="flex w-full items-center justify-between px-3 py-2.5 text-left text-sm hover:bg-gray-50 focus:bg-gray-50 focus:outline-none">
              <span className="font-medium text-navy">{project.title}</span>
              <span className="text-xs text-navy/65">{project.statusLabel}</span>
            </button>
          </li>
        ))}
      </ul>
    </Sheet>
  )
}

export default function DiscoveryCenter({ items, groups, projects, hasAccount }) {
  const router = useRouter()
  const [view, setView] = useState(() => (items.some((d) => d.state === "new") ? "new" : "candidate"))
  const [query, setQuery] = useState("")
  const [owner, setOwner] = useState("")
  const [selected, setSelected] = useState(() => new Set())
  const [linking, setLinking] = useState(null)
  const { run, pending } = useAction()

  const owners = useMemo(() => [...new Set(items.map((d) => d.repository.ownerLogin))].sort(), [items])
  const counts = Object.fromEntries(VIEWS.map((v) => [v.key, items.filter(v.test).length]))
  const term = query.trim().toLowerCase()
  const visible = items.filter(
    (d) =>
      VIEWS.find((v) => v.key === view).test(d) &&
      (!owner || d.repository.ownerLogin === owner) &&
      (!term || `${d.repository.fullName} ${d.repository.description ?? ""} ${d.repository.detectedStack.join(" ")}`.toLowerCase().includes(term))
  )
  const byId = Object.fromEntries(items.map((d) => [d.id, d]))
  const groupSuggestions = groups.filter((g) => g.repositoryIds.every((id) => byId[id] && byId[id].state !== "ignored"))

  const toggle = (id) =>
    setSelected((previous) => {
      const next = new Set(previous)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  if (!items.length) {
    return (
      <Card>
        <EmptyState
          icon={Sparkles}
          title={hasAccount ? "Aucun projet détecté pour l'instant" : "Connectez GitHub pour détecter vos projets"}
          text={
            hasAccount
              ? "Lancez une synchronisation : vos dépôts et contributions seront analysés, sans rien publier."
              : "Vos dépôts et les projets auxquels vous avez contribué apparaîtront ici, prêts à être complétés."
          }
          action={hasAccount ? <GitHubSyncButton variant="primary" /> : <Link href="/admin/parametres#github" className="text-sm font-medium text-accent">Configurer l&apos;intégration GitHub</Link>}
        />
      </Card>
    )
  }

  return (
    <>
      <div className="mb-3 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div role="tablist" aria-label="Filtrer les projets détectés" className="-mx-4 flex min-w-0 gap-1 overflow-x-auto px-4 pb-1 lg:mx-0 lg:px-0 lg:pb-0">
          {VIEWS.map((v) => (
            <button
              key={v.key}
              type="button"
              role="tab"
              aria-selected={view === v.key}
              onClick={() => {
                setView(v.key)
                setSelected(new Set())
              }}
              className={cx(
                "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3 text-sm font-medium transition-colors",
                view === v.key ? "bg-navy text-white" : "text-navy/65 hover:bg-white hover:text-navy"
              )}
            >
              {v.label}
              <span className={cx("rounded-full px-1.5 text-xs", view === v.key ? "bg-white/20" : "bg-navy/5")}>{counts[v.key]}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <label htmlFor="discovery-owner" className="sr-only">
            Propriétaire ou organisation
          </label>
          <select id="discovery-owner" value={owner} onChange={(e) => setOwner(e.target.value)} className={cx(inputBase, "h-10 py-2 text-base sm:text-sm sm:w-48")}>
            <option value="">Tous les propriétaires</option>
            {owners.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
          <div className="relative sm:w-64">
            <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-navy/40" />
            <label htmlFor="discovery-search" className="sr-only">
              Rechercher un dépôt
            </label>
            <input id="discovery-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Rechercher un dépôt…" className={cx(inputBase, "h-10 py-2 pl-9")} />
          </div>
        </div>
      </div>

      {view !== "ignored" && groupSuggestions.length > 0 && (
        <div className="mb-3 space-y-2">
          {groupSuggestions.slice(0, 3).map((group) => (
            <p key={group.key} className="flex flex-wrap items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy/75">
              <Layers size={16} aria-hidden="true" className="text-accent" />
              {group.repositoryIds.map((id) => byId[id].repository.name).join(" + ")} semblent former une même application.
              <Button variant="ghost" size="sm" onClick={() => setSelected(new Set(group.repositoryIds))}>
                Sélectionner pour regrouper
              </Button>
            </p>
          ))}
        </div>
      )}

      {selected.size > 0 && (
        <div role="region" aria-label="Actions sur la sélection" className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-accent/25 bg-accent/5 px-3 py-2 text-sm">
          <span className="font-medium text-navy">{selected.size} dépôt{selected.size > 1 ? "s" : ""}</span>
          <Button size="sm" onClick={() => run(() => createProjectFromDiscoveriesAction([...selected], [...selected][0]), { refresh: false })}>
            <Layers size={15} aria-hidden="true" />
            {selected.size > 1 ? "Regrouper en une seule fiche" : "Créer la fiche"}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setLinking([...selected])}>
            Associer à une réalisation
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => run(() => ignoreDiscoveriesAction([...selected], "Ignoré en groupe"), { success: "Dépôts ignorés.", onDone: () => setSelected(new Set()) })}
          >
            Ignorer la sélection
          </Button>
          {selected.size > 1 && <span className="text-xs text-navy/65">Le premier sélectionné sera le dépôt principal (modifiable ensuite).</span>}
        </div>
      )}

      <Card className={cx("overflow-visible transition-opacity", pending && "opacity-70")} aria-busy={pending}>
        {visible.length === 0 ? (
          <EmptyState icon={Search} title="Rien dans cette vue" text={view === "new" ? "Aucun nouveau projet : tout est traité." : "Changez de vue ou de filtre."} />
        ) : (
          <ul className="divide-y divide-gray-100">
            {visible.map((item) => (
              <DiscoveryCard key={item.id} item={item} selected={selected.has(item.id)} onToggle={() => toggle(item.id)} run={run} onLink={setLinking} />
            ))}
          </ul>
        )}
      </Card>
      {view === "access" && (
        <p className="mt-3 text-xs text-navy/65">
          Ces dépôts sont accessibles avec votre compte (organisation, invitation) mais aucune contribution n&apos;y a été trouvée. Confirmez votre participation uniquement si vous y avez réellement travaillé.
        </p>
      )}

      <LinkSheet
        open={Boolean(linking)}
        onClose={() => setLinking(null)}
        projects={projects}
        onPick={(projectId) => {
          const list = linking
          setLinking(null)
          run(() => linkDiscoveriesToProjectAction(list, projectId), {
            success: "Dépôt associé : le contenu de la réalisation n'a pas été modifié.",
            onDone: () => {
              setSelected(new Set())
              router.refresh()
            },
          })
        }}
      />
    </>
  )
}
