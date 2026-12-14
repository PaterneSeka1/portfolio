import Link from "next/link"
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Eye,
  ExternalLink,
  FileCheck2,
  FolderKanban,
  FolderSearch,
  GitCompareArrows,
  Github,
  ImagePlus,
  Inbox,
  Mail,
  Plus,
  Star,
} from "lucide-react"
import { getDashboardData } from "@/features/dashboard/server/overview"
import { getGitHubDashboard } from "@/features/github/server/db"
import GitHubDashboardCard from "./GitHubDashboardCard"
import GitHubSyncButton from "../_ui/GitHubSyncButton"
import { formatRelative } from "@/shared/format/admin"
import { Badge, ButtonLink, Card, CardHeader, EmptyState, PageHeader, StatusBadge, cx } from "../_ui/primitives"
import InstallCard from "../_pwa/InstallCard"

export const dynamic = "force-dynamic"
export const metadata = { title: "Tableau de bord — PS Admin" }

const RUN_LABEL = { success: "réussie", partial: "partielle", failed: "interrompue", running: "en cours" }

/** Items that call for an action, from real data only (nothing shown when the count is 0). */
function todoItems({ counts, missingImages }, github) {
  return [
    github.detected > 0 && { key: "detected", icon: FolderSearch, label: "Nouvelles réalisations détectées", count: github.detected, href: "/admin/projets?vue=detectes" },
    counts.unread > 0 && { key: "unread", icon: Mail, label: "Messages non lus", count: counts.unread, href: "/admin/messages?filtre=nouveaux" },
    missingImages.length > 0 && {
      key: "images",
      icon: ImagePlus,
      label: "Captures à ajouter",
      count: missingImages.length,
      href: missingImages.length === 1 ? `/admin/projets/${missingImages[0].id}#media-section` : "/admin/projets?filtre=captures",
    },
    github.changes > 0 && { key: "changes", icon: GitCompareArrows, label: "Modifications GitHub à valider", count: github.changes, href: "/admin/projets?filtre=avalider" },
    github.ready > 0 && { key: "ready", icon: FileCheck2, label: "Fiches prêtes à publier", count: github.ready, href: "/admin/projets?filtre=brouillons" },
    github.accountIssues?.length > 0 && { key: "account", icon: AlertTriangle, label: "Connexion GitHub à vérifier", count: github.accountIssues.length, href: "/admin/parametres#github", warn: true },
  ].filter(Boolean)
}

function HeroTile({ href, value, label, n, highlight }) {
  return (
    <Link
      href={href}
      style={{ "--n": n }}
      className="admin-press flex min-h-24 flex-col justify-between rounded-2xl bg-white/[0.07] p-4 ring-1 ring-inset ring-white/10 hover:bg-white/10"
    >
      <span className={cx("font-heading text-[28px] font-bold leading-none tabular-nums", highlight && value > 0 ? "text-accent-light" : "text-white")}>{value}</span>
      <span className="mt-2 text-[13px] leading-tight text-white/75">{label}</span>
    </Link>
  )
}

function Stat({ href, label, value, hint, icon: Icon, highlight, n }) {
  return (
    <Link
      href={href}
      style={{ "--n": n }}
      className="admin-press group flex flex-col justify-between rounded-xl border border-gray-200 bg-white p-4 hover:border-gray-300 sm:p-5"
    >
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-navy/65">{label}</p>
        <Icon size={18} aria-hidden="true" className={highlight ? "text-accent" : "text-navy/65"} />
      </div>
      <p className="mt-3 font-heading text-3xl font-bold text-navy tabular-nums">{value}</p>
      <p className="mt-1 text-xs text-navy/70 group-hover:text-navy/70">{hint}</p>
    </Link>
  )
}

function GitHubMini({ github }) {
  if (!github.hasAccount) {
    return (
      <Link href="/admin/parametres#github" className="admin-press mt-3 flex items-center gap-3 rounded-2xl bg-white/[0.07] p-4 ring-1 ring-inset ring-white/10">
        <Github size={20} aria-hidden="true" className="shrink-0 text-white/80" />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-white">GitHub</span>
          <span className="block text-[13px] text-white/65">Connecter un compte pour détecter vos projets</span>
        </span>
        <ChevronRight size={18} aria-hidden="true" className="text-white/50" />
      </Link>
    )
  }
  const run = github.run
  const status = run ? `Synchronisation ${RUN_LABEL[run.status] ?? ""} ${formatRelative(run.finishedAt ?? run.startedAt)}` : "Aucune synchronisation pour l'instant"
  return (
    <div className="mt-3 flex items-center gap-3 rounded-2xl bg-white/[0.07] p-4 ring-1 ring-inset ring-white/10">
      <Github size={20} aria-hidden="true" className="shrink-0 text-white/80" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-white">GitHub</p>
        <p className="truncate text-[13px] text-white/65">{status}</p>
      </div>
      <GitHubSyncButton size="sm" variant="accent" compact />
    </div>
  )
}

const plural = (count, one, many) => `${count} ${count > 1 ? many : one}`

/**
 * Quick actions: one full-width row per action on phones (natural vertical scroll, no carousel),
 * a grid from 768px. Each row says what it does and, when useful, how much is waiting.
 */
function QuickActions({ github, counts, missingImages, recentProjects }) {
  const lastProject = recentProjects[0]
  const capturesHref = missingImages[0] ? `/admin/projets/${missingImages[0].id}#media-section` : lastProject ? `/admin/projets/${lastProject.id}#media-section` : "/admin/projets"
  const actions = [
    { href: "/admin/projets/nouveau", label: "Nouvelle réalisation", description: "Partir d'une fiche vide", icon: Plus, primary: true },
    {
      href: capturesHref,
      label: "Ajouter des captures",
      description: missingImages.length ? `${plural(missingImages.length, "réalisation", "réalisations")} sans capture` : "Compléter une galerie",
      icon: ImagePlus,
    },
    {
      href: "/admin/projets?vue=detectes",
      label: "Examiner les projets détectés",
      description: !github.hasAccount ? "GitHub non connecté" : github.detected ? `${plural(github.detected, "projet", "projets")} à examiner` : "Aucun nouveau projet",
      icon: FolderSearch,
    },
    { href: "/admin/messages", label: "Lire les messages", description: counts.unread ? `${plural(counts.unread, "message non lu", "messages non lus")}` : "Tout est lu", icon: Inbox },
    lastProject && { href: `/admin/projets/${lastProject.id}/apercu`, label: "Prévisualiser", description: lastProject.title, icon: Eye },
  ].filter(Boolean)
  return (
    <section aria-labelledby="quick-actions" className="mt-6">
      <h2 id="quick-actions" className="mb-2.5 font-heading text-[15px] font-semibold text-navy">
        Actions rapides
      </h2>
      <ul className="admin-stagger grid gap-2 md:grid-cols-2 xl:grid-cols-3">
        {actions.map((action, index) => {
          const Icon = action.icon
          return (
            <li key={action.label} style={{ "--n": index }}>
              <Link
                href={action.href}
                className="admin-press group flex min-h-16 items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 hover:border-gray-300 hover:bg-gray-50"
              >
                <span className={cx("flex h-10 w-10 shrink-0 items-center justify-center rounded-lg", action.primary ? "bg-accent text-white" : "bg-accent/10 text-accent")}>
                  <Icon size={19} aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-semibold leading-snug text-navy">{action.label}</span>
                  <span className="block truncate text-[13px] text-navy/65">{action.description}</span>
                </span>
                <ChevronRight size={18} aria-hidden="true" className="shrink-0 text-navy/40 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function TodoList({ items }) {
  return (
    <section aria-labelledby="todo" className="lg:mt-0">
      <h2 id="todo" className="mb-2.5 font-heading text-[15px] font-semibold text-navy lg:sr-only">
        À traiter
      </h2>
      {items.length === 0 ? (
        <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white px-4 py-4 text-sm text-navy/75">
          <CheckCircle2 size={18} aria-hidden="true" className="shrink-0 text-emerald-600" />
          Rien à traiter pour l&apos;instant.
        </div>
      ) : (
        <ul className="admin-stagger divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-200 bg-white">
          {items.map((item, index) => {
            const Icon = item.icon
            return (
              <li key={item.key} style={{ "--n": index }}>
                <Link href={item.href} className="admin-press flex min-h-14 items-center gap-3 px-4 py-3 hover:bg-gray-50">
                  <span className={cx("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", item.warn ? "bg-amber-50 text-amber-600" : "bg-accent/10 text-accent")}>
                    <Icon size={18} aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1 text-sm font-medium text-navy">{item.label}</span>
                  <span className="font-heading text-sm font-semibold tabular-nums text-navy">{item.count}</span>
                  <ChevronRight size={18} aria-hidden="true" className="text-navy/65" />
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

export default async function AdminDashboard() {
  const [data, github] = await Promise.all([getDashboardData(), getGitHubDashboard()])
  const { counts, recentMessages, recentProjects, attention, missingImages } = data
  const todo = todoItems(data, github)
  const githubData = JSON.parse(JSON.stringify(github))

  return (
    <>
      {/* ---------- Mobile: hero continuing the navy app bar ---------- */}
      <section aria-labelledby="dashboard-title" className="-mx-4 -mt-5 rounded-b-[28px] bg-navy px-4 pb-5 pt-3 text-white sm:-mx-6 sm:-mt-8 sm:px-6 lg:hidden">
        <p className="text-[13px] text-white/60">Tableau de bord</p>
        <h1 id="dashboard-title" className="mt-0.5 font-heading text-2xl font-bold">
          Mes réalisations
        </h1>
        <div className="admin-stagger mt-4 grid grid-cols-2 gap-2.5">
          <HeroTile n={0} href="/admin/projets?filtre=publies" value={counts.published} label="Publiées" />
          <HeroTile n={1} href="/admin/projets?vue=detectes" value={github.detected} label="Nouveaux projets" highlight />
          <HeroTile n={2} href="/admin/projets?filtre=brouillons" value={counts.draft} label="Brouillons" />
          <HeroTile n={3} href="/admin/messages?filtre=nouveaux" value={counts.unread} label="Messages non lus" highlight />
        </div>
        <GitHubMini github={githubData} />
      </section>

      {/* ---------- Desktop header and counters ---------- */}
      <div className="hidden lg:block">
        <PageHeader
          title="Tableau de bord"
          description="L'essentiel sur le contenu publié, les projets détectés et les demandes reçues."
          actions={
            <>
              <ButtonLink href="/" external variant="secondary">
                <ExternalLink size={16} aria-hidden="true" />
                Voir le site
              </ButtonLink>
            </>
          }
        />
        <div className="admin-stagger grid grid-cols-4 gap-4">
          <Stat n={0} href="/admin/projets?filtre=publies" label="Publiées" value={counts.published} hint={counts.featured ? `Dont ${counts.featured} mise${counts.featured > 1 ? "s" : ""} en avant` : "Réalisations en ligne"} icon={CheckCircle2} />
          <Stat n={1} href="/admin/projets?vue=detectes" label="Nouveaux projets" value={github.detected} hint={github.hasAccount ? "Détectés sur GitHub, à examiner" : "GitHub non connecté"} icon={FolderSearch} highlight={github.detected > 0} />
          <Stat n={2} href="/admin/projets?filtre=brouillons" label="Brouillons" value={counts.draft} hint="En préparation" icon={FolderKanban} />
          <Stat n={3} href="/admin/messages?filtre=nouveaux" label="Messages non lus" value={counts.unread} hint={counts.unread ? "À traiter" : "Tout est lu"} icon={Inbox} highlight={counts.unread > 0} />
        </div>
      </div>

      <InstallCard />

      <QuickActions github={githubData} counts={counts} missingImages={missingImages} recentProjects={recentProjects} />

      {/* Order (phones and desktop): actions, what calls for an action, recent work, GitHub, activity. */}
      <div className="mt-6 lg:grid lg:grid-cols-5 lg:gap-6">
        <div className="lg:col-span-2">
          <Card className="hidden lg:block" aria-labelledby="todo-desktop">
            <CardHeader id="todo-desktop" title="À traiter" description="Éléments qui attendent une action de votre part." />
            <div className="p-4">
              <TodoList items={todo} />
            </div>
          </Card>
          <div className="lg:hidden">
            <TodoList items={todo} />
          </div>
        </div>
        <Card className="mt-6 lg:col-span-3 lg:mt-0" aria-labelledby="recent-projects">
          <CardHeader
            id="recent-projects"
            title="Modifiées récemment"
            actions={
              <Link href="/admin/projets" className="-my-2 inline-flex min-h-10 items-center gap-1 text-sm font-medium text-accent hover:text-navy">
                Toutes les réalisations
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            }
          />
          {recentProjects.length === 0 ? (
            <EmptyState
              icon={FolderKanban}
              title="Aucune réalisation"
              text="Créez votre première réalisation pour commencer à construire le portfolio."
              action={
                <ButtonLink href="/admin/projets/nouveau" variant="primary">
                  <Plus size={16} aria-hidden="true" />
                  Créer une réalisation
                </ButtonLink>
              }
            />
          ) : (
            <ul className="divide-y divide-gray-100">
              {recentProjects.map((project) => (
                <li key={project.id}>
                  <Link href={`/admin/projets/${project.id}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-3.5 hover:bg-gray-50 sm:px-6">
                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-navy">{project.title}</span>
                    {project.featured && (
                      <Badge tone="accent">
                        <Star size={11} aria-hidden="true" />
                        En avant
                      </Badge>
                    )}
                    <StatusBadge status={project.status} />
                    <span className="w-full text-xs text-navy/70 sm:w-28 sm:text-right">{formatRelative(project.updatedAt)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="mt-6 gap-6 lg:grid lg:grid-cols-5">
        {/* Phones: the GitHub status and its sync button sit in the summary at the top. */}
        <div className="hidden lg:col-span-3 lg:block">
          <GitHubDashboardCard data={githubData} className="mt-0" />
        </div>
        <div className="space-y-6 lg:col-span-2">
          <Card aria-labelledby="recent-messages">
            <CardHeader
              id="recent-messages"
              title="Derniers messages"
              actions={
                <Link href="/admin/messages" className="-my-2 inline-flex min-h-10 items-center gap-1 text-sm font-medium text-accent hover:text-navy">
                  Tout voir
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              }
            />
            {recentMessages.length === 0 ? (
              <EmptyState icon={Inbox} title="Aucun message pour l'instant" text="Les demandes envoyées depuis la page Contact apparaîtront ici." />
            ) : (
              <ul className="divide-y divide-gray-100">
                {recentMessages.map((message) => (
                  <li key={message.id}>
                    <Link href={`/admin/messages/${message.id}`} className="flex items-center gap-3 px-5 py-3.5 hover:bg-gray-50 sm:px-6">
                      <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${message.status === "new" ? "bg-accent" : "bg-transparent"}`} />
                      <div className="min-w-0 flex-1">
                        <p className={`truncate text-sm ${message.status === "new" ? "font-semibold text-navy" : "text-navy/80"}`}>
                          {message.name}
                          {message.company && <span className="font-normal text-navy/70"> · {message.company}</span>}
                        </p>
                        <p className="truncate text-xs text-navy/70">{message.projectType}</p>
                      </div>
                      <span className="shrink-0 text-xs text-navy/70">{formatRelative(message.createdAt)}</span>
                      {message.status === "new" && <span className="sr-only">(non lu)</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card aria-labelledby="attention">
            <CardHeader id="attention" title="À compléter" description="Réalisations publiées auxquelles il manque des éléments visibles par les visiteurs." />
            {attention.length === 0 ? (
              <EmptyState icon={CheckCircle2} title="Rien à signaler" text="Toutes les réalisations publiées sont complètes." />
            ) : (
              <ul className="divide-y divide-gray-100">
                {attention.map((group) => (
                  <li key={group.key} className="flex gap-3 px-5 py-3.5 sm:px-6">
                    <AlertTriangle size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-amber-500" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-navy">
                        {group.label} <span className="font-normal text-navy/70">· {group.projects.length}</span>
                      </p>
                      <p className="mt-0.5 text-xs text-navy/70">{group.hint}</p>
                      <p className="mt-1.5 flex flex-wrap gap-x-2 gap-y-1 text-xs">
                        {group.projects.map((project) => (
                          <Link key={project.id} href={`/admin/projets/${project.id}`} className="inline-flex min-h-6 items-center text-accent hover:underline">
                            {project.title}
                          </Link>
                        ))}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </>
  )
}
