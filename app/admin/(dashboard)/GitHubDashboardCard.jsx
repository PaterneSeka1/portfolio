import Link from "next/link"
import { AlertTriangle, ArrowRight, Github } from "lucide-react"
import { Badge, Card, CardHeader } from "../_ui/primitives"
import GitHubSyncButton from "../_ui/GitHubSyncButton"
import { formatRelative } from "../../../lib/format-admin"

const RUN_TONE = { success: "success", partial: "warning", failed: "danger", running: "info" }
const RUN_LABEL = { success: "réussie", partial: "partielle", failed: "interrompue", running: "en cours" }

function Item({ href, value, label, tone }) {
  return (
    <Link href={href} className="group flex flex-col rounded-lg border border-gray-200 px-4 py-3 transition-colors hover:border-gray-300">
      <span className={tone === "accent" && value ? "font-heading text-2xl font-bold text-accent" : "font-heading text-2xl font-bold text-navy"}>{value}</span>
      <span className="text-xs text-navy/70 group-hover:text-navy">{label}</span>
    </Link>
  )
}

/** GitHub part of the dashboard: only what calls for an action. */
export default function GitHubDashboardCard({ data, className = "mt-6" }) {
  if (!data.hasAccount) {
    return (
      <Card className={className} aria-labelledby="github-dashboard">
        <CardHeader
          id="github-dashboard"
          title="Projets détectés sur GitHub"
          description="Connectez GitHub : vos dépôts et contributions deviendront des fiches préremplies, publiées seulement après validation."
          actions={
            <Link href="/admin/parametres#github" className="inline-flex items-center gap-1 text-sm font-medium text-accent hover:text-navy">
              <Github size={15} aria-hidden="true" />
              Connecter GitHub
            </Link>
          }
        />
      </Card>
    )
  }
  const issues = [...data.accountIssues.map((a) => `Compte ${a.login} : ${a.lastError ?? "à reconnecter"}`), ...data.flagged.map((p) => p.reason)]
  return (
    <Card className={className} aria-labelledby="github-dashboard">
      <CardHeader
        id="github-dashboard"
        title="Réalisations et GitHub"
        description={
          data.run
            ? `Dernière synchronisation ${RUN_LABEL[data.run.status] ?? ""} ${formatRelative(data.run.finishedAt ?? data.run.startedAt)}.`
            : "Aucune synchronisation pour l'instant."
        }
        actions={<GitHubSyncButton size="sm" />}
      />
      <div className="grid grid-cols-2 gap-3 px-5 py-4 sm:grid-cols-4 sm:px-6">
        <Item href="/admin/projets?vue=detectes" value={data.detected} label="Projets détectés à examiner" tone="accent" />
        <Item href="/admin/projets?filtre=brouillons" value={data.toComplete} label="Fiches à compléter" />
        <Item href="/admin/projets?filtre=brouillons" value={data.ready} label="Prêtes à publier" />
        <Item href="/admin/projets?filtre=avalider" value={data.changes} label="Modifications à valider" />
      </div>
      {data.run?.status && data.run.status !== "success" && (
        <p className="flex items-center gap-2 px-5 pb-3 text-sm text-navy/70 sm:px-6">
          <Badge tone={RUN_TONE[data.run.status]} dot>
            Synchronisation {RUN_LABEL[data.run.status]}
          </Badge>
          <Link href="/admin/parametres#github" className="text-accent hover:text-navy">
            Détails
          </Link>
        </p>
      )}
      {issues.length > 0 && (
        <ul className="divide-y divide-gray-100 border-t border-gray-100">
          {issues.slice(0, 4).map((issue, index) => (
            <li key={index} className="flex gap-3 px-5 py-3 text-sm text-navy/80 sm:px-6">
              <AlertTriangle size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-amber-500" />
              {issue}
            </li>
          ))}
        </ul>
      )}
      {data.skillSuggestions?.length > 0 && (
        <p className="border-t border-gray-100 px-5 py-3 text-sm text-navy/70 sm:px-6">
          Utilisées dans vos projets mais absentes de la page Technologies : {data.skillSuggestions.map((s) => s.name).join(", ")}.{" "}
          <Link href="/admin/competences" className="font-medium text-accent hover:text-navy">
            Les ajouter si vous les maîtrisez
          </Link>
        </p>
      )}
      {data.newCount > 0 && (
        <div className="border-t border-gray-100 px-5 py-3 sm:px-6">
          <Link href="/admin/projets?vue=detectes" className="inline-flex items-center gap-1 text-sm font-medium text-accent hover:text-navy">
            Voir les {data.newCount} nouveau{data.newCount > 1 ? "x" : ""} projet{data.newCount > 1 ? "s" : ""}
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
      )}
    </Card>
  )
}
