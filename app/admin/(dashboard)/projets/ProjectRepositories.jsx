"use client"

import { useState } from "react"
import { ExternalLink, Github, Link2Off, Lock, Plus, Star } from "lucide-react"
import { Badge, Button, FormSection, IconButton, cx, inputBase } from "../../_ui/primitives"
import { useAction, useConfirm } from "../../_ui/overlays"
import { addRepositoryByUrlAction, resolveRepositoryChangeAction, unlinkRepositoryAction, updateRepositoryLinkAction } from "../../../../lib/actions/github"
import { QUALIFICATIONS } from "../../../../lib/github/qualify"

const ROLES = [
  { value: "main", label: "Application" },
  { value: "frontend", label: "Frontend" },
  { value: "backend", label: "Backend / API" },
  { value: "mobile", label: "Mobile" },
  { value: "library", label: "Bibliothèque partagée" },
  { value: "infra", label: "Infrastructure" },
  { value: "other", label: "Autre" },
]

const FIELD_LABELS = {
  description: "Description GitHub",
  homepage: "Lien de démonstration",
  isPrivate: "Visibilité du dépôt",
  isArchived: "Archivage",
  topics: "Topics",
  fullName: "Nom du dépôt",
  ownerLogin: "Propriétaire",
  detectedStack: "Technologies détectées",
  accessState: "Accès",
}

const show = (value) => {
  if (value === null || value === undefined || value === "") return "—"
  if (typeof value === "boolean") return value ? "oui" : "non"
  if (Array.isArray(value)) return value.length ? value.join(", ") : "—"
  return String(value)
}
const APPLICABLE = new Set(["description", "homepage", "fullName", "detectedStack"])

function Evidence({ contributions }) {
  const sum = (kind) => contributions.filter((c) => c.kind === kind).reduce((total, c) => total + c.count, 0)
  const parts = [
    [sum("commit"), "commit"],
    [sum("pull_request_merged"), "PR fusionnée"],
    [sum("pull_request_open") + sum("pull_request_closed"), "PR proposée"],
    [sum("review"), "revue"],
  ].filter(([count]) => count > 0)
  if (!parts.length) return null
  return <span>{parts.map(([count, label]) => `${count} ${label}${count > 1 ? "s" : ""}`).join(" · ")}</span>
}

/**
 * Repositories linked to a project. Contribution statistics stay in the admin:
 * they are never shown on the public site.
 */
export default function ProjectRepositories({ projectId, links, publicGithubUrl }) {
  const { run, pending } = useAction()
  const { ask, dialog } = useConfirm()
  const [url, setUrl] = useState("")

  return (
    <FormSection
      id="repositories-section"
      title="Dépôts & liens"
      description="Dépôts GitHub associés (un projet peut en regrouper plusieurs). Le lien public se règle dans « Général » ; un dépôt privé n'est jamais lié."
    >
      {/* Changes here are saved immediately: they must not mark the project form as edited. */}
      <div className="space-y-5" onChange={(event) => event.stopPropagation()}>
        {links.length === 0 ? (
          <p className="text-sm text-navy/70">Aucun dépôt associé. Les projets créés depuis le centre de découverte sont associés automatiquement.</p>
        ) : (
          <ul className={cx("space-y-3", pending && "opacity-70")}>
            {links.map((link) => {
              const repo = link.repository
              const changes = Array.isArray(repo.discovery?.changes) ? repo.discovery.changes : []
              const qualification = QUALIFICATIONS[repo.discovery?.qualification]
              return (
                <li key={link.id} className="rounded-lg border border-gray-200 p-4">
                  <div className="flex flex-wrap items-start gap-3">
                    <Github size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-navy/65" />
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-navy">
                        {repo.fullName}
                        {link.isPrimary && <Badge tone="accent">Principal</Badge>}
                        {repo.isPrivate && (
                          <Badge tone="neutral">
                            <Lock size={11} aria-hidden="true" /> Privé
                          </Badge>
                        )}
                        {repo.accessState !== "accessible" && <Badge tone="warning">Plus accessible</Badge>}
                        {link.linkedBy === "manual" && repo.discovery?.qualification === "unproven" && <Badge tone="neutral">Déclaration manuelle</Badge>}
                        {qualification && repo.discovery?.qualification !== "unproven" && <Badge tone={qualification.tone}>{qualification.label}</Badge>}
                      </p>
                      <p className="mt-0.5 flex flex-wrap gap-x-2 text-xs text-navy/65">
                        <Evidence contributions={repo.contributions} />
                        {repo.detectedStack.length > 0 && <span>· {repo.detectedStack.slice(0, 5).join(", ")}</span>}
                      </p>
                      {publicGithubUrl && repo.isPrivate && publicGithubUrl.toLowerCase().includes(repo.fullName.toLowerCase()) && (
                        <p className="mt-1 text-xs text-red-600">Le lien public pointe vers ce dépôt privé : retirez-le dans « Général ».</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <label htmlFor={`role-${link.id}`} className="sr-only">
                        Rôle du dépôt
                      </label>
                      <select
                        id={`role-${link.id}`}
                        value={link.role}
                        onChange={(event) =>
                          run(() => updateRepositoryLinkAction(projectId, repo.id, { role: event.target.value }), { success: "Rôle mis à jour." })
                        }
                        className={cx(inputBase, "h-9 w-auto py-1 text-base sm:text-sm")}
                      >
                        {ROLES.map((role) => (
                          <option key={role.value} value={role.value}>
                            {role.label}
                          </option>
                        ))}
                      </select>
                      {!link.isPrimary && (
                        <IconButton
                          icon={Star}
                          label="Définir comme dépôt principal"
                          onClick={() =>
                            run(() => updateRepositoryLinkAction(projectId, repo.id, { primary: true }), { success: "Dépôt principal mis à jour." })
                          }
                        />
                      )}
                      <a
                        href={repo.htmlUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Ouvrir ${repo.fullName} sur GitHub`}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-navy/70 hover:bg-navy/5 hover:text-navy"
                      >
                        <ExternalLink size={17} aria-hidden="true" />
                      </a>
                      <IconButton
                        icon={Link2Off}
                        tone="danger"
                        label="Dissocier ce dépôt"
                        onClick={() =>
                          ask({
                            title: `Dissocier ${repo.fullName} ?`,
                            description: "Le dépôt redevient un candidat du centre de découverte. Le contenu de la réalisation n'est pas modifié.",
                            confirmLabel: "Dissocier",
                            onConfirm: () => run(() => unlinkRepositoryAction(projectId, repo.id), { success: "Dépôt dissocié." }),
                          })
                        }
                      />
                    </div>
                  </div>

                  {changes.length > 0 && (
                    <div className="mt-3 space-y-2 border-t border-gray-100 pt-3">
                      <p className="text-xs font-semibold tracking-wide text-navy/70 uppercase">Changements sur GitHub</p>
                      {changes.map((change) => (
                        <div key={change.field} className="flex flex-col gap-2 rounded-md bg-gray-50 px-3 py-2 text-sm sm:flex-row sm:items-center">
                          <div className="min-w-0 flex-1">
                            <p className="font-medium text-navy">{FIELD_LABELS[change.field] ?? change.field}</p>
                            <p className="text-xs text-navy/70">
                              <span className="line-through">{show(change.before)}</span> → <span className="text-navy">{show(change.after)}</span>
                            </p>
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {APPLICABLE.has(change.field) && (
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() =>
                                  run(() => resolveRepositoryChangeAction(projectId, repo.id, change.field, "apply"), {
                                    success: "Suggestion appliquée (en brouillon si la fiche est publiée).",
                                    refresh: false,
                                    // The form fields are uncontrolled: reload to show the applied value.
                                    onDone: () => window.location.reload(),
                                  })
                                }
                              >
                                Appliquer
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                run(() => resolveRepositoryChangeAction(projectId, repo.id, change.field, "keep"), { success: "Votre version est conservée." })
                              }
                            >
                              Garder ma version
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                run(() => resolveRepositoryChangeAction(projectId, repo.id, change.field, "never"), {
                                  success: "Ce type de changement ne sera plus proposé.",
                                })
                              }
                            >
                              Ne plus proposer
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        )}

        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label htmlFor="add-repo-url" className="mb-1.5 block text-sm font-medium text-navy">
              Associer un dépôt par son adresse
            </label>
            <input
              id="add-repo-url"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              // Inside the project form: Enter must not submit the whole form.
              onKeyDown={(event) => {
                if (event.key === "Enter") event.preventDefault()
              }}
              placeholder="https://github.com/compte/depot"
              inputMode="url"
              className={inputBase}
            />
          </div>
          <Button
            variant="secondary"
            disabled={!url.trim()}
            onClick={() =>
              run(() => addRepositoryByUrlAction(projectId, url), {
                success: "Dépôt associé.",
                onDone: () => setUrl(""),
              })
            }
          >
            <Plus size={16} aria-hidden="true" />
            Associer
          </Button>
        </div>
      </div>
      {dialog}
    </FormSection>
  )
}
