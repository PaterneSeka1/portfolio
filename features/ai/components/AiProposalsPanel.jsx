"use client"

/**
 * AI writing of a project page, reviewed field by field (audit ADM-07).
 *
 * 1. The admin sees what will be sent (repositories, provider, model) and
 *    confirms explicitly when a repository is private.
 * 2. The run advances step by step (sources → French → English); each call
 *    stays within the page time budget and can be resumed after a failure.
 * 3. Proposals are shown before/after; filling an empty field is preselected,
 *    replacing a written text never is. Nothing changes until "Appliquer".
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { AlertTriangle, Check, Lock, RefreshCw, Sparkles, X } from "lucide-react"
import toast from "react-hot-toast"
import { Badge, Button, cx } from "../../../app/admin/_ui/primitives"
import {
  advanceProjectAiAction,
  applyProjectAiAction,
  cancelProjectAiAction,
  projectAiViewAction,
  startProjectAiAction,
} from "../actions/runs"

const STEPS = [
  { key: "sources", label: "Lecture des dépôts" },
  { key: "draft_fr", label: "Rédaction en français" },
  { key: "translate_en", label: "Traduction anglaise" },
  { key: "done", label: "Propositions prêtes" },
]

const MAX_ADVANCES = 6

function display(value) {
  if (value === null || value === undefined || value === "") return "—"
  if (Array.isArray(value)) return value.join(", ")
  return String(value)
}

function StepList({ run }) {
  const index = STEPS.findIndex((step) => step.key === run.step)
  return (
    <ol className="flex flex-wrap gap-2 text-xs" aria-label="Étapes de la rédaction IA">
      {STEPS.map((step, position) => {
        const done = position < index || run.step === "done"
        const current = position === index && run.step !== "done"
        return (
          <li
            key={step.key}
            aria-current={current ? "step" : undefined}
            className={cx(
              "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 ring-1 ring-inset",
              done ? "bg-emerald-50 text-emerald-800 ring-emerald-200" : current ? "bg-violet-100 text-violet-900 ring-violet-300" : "bg-white text-slate-500 ring-slate-200"
            )}
          >
            {done ? <Check size={12} aria-hidden="true" /> : <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />}
            {step.label}
          </li>
        )
      })}
    </ol>
  )
}

function ProposalRow({ proposal, checked, onToggle, applied }) {
  const id = `ai-${proposal.key}`
  return (
    <li className="rounded-lg border border-slate-200 bg-white p-3">
      <div className="flex items-start gap-3">
        <input id={id} type="checkbox" className="mt-1 h-4 w-4 accent-violet-700" checked={checked} onChange={onToggle} />
        <div className="min-w-0 flex-1">
          <label htmlFor={id} className="flex flex-wrap items-center gap-2 text-sm font-medium text-slate-900">
            {proposal.label}
            {proposal.mode === "replace" ? <Badge tone="warning">Remplace votre texte</Badge> : <Badge tone="success">Champ vide</Badge>}
            {proposal.check && <Badge tone="info">À vérifier</Badge>}
            {applied && <Badge>Déjà appliqué une fois</Badge>}
          </label>
          <div className="mt-2 grid gap-2 text-sm md:grid-cols-2">
            <div className="rounded-md bg-slate-50 p-2">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Avant</p>
              <p className="mt-1 line-clamp-6 whitespace-pre-line break-words text-slate-600">{display(proposal.before)}</p>
            </div>
            <div className="rounded-md bg-violet-50 p-2">
              <p className="text-xs font-medium uppercase tracking-wide text-violet-700">Proposition</p>
              <p className="mt-1 line-clamp-6 whitespace-pre-line break-words text-slate-900">{display(proposal.after)}</p>
            </div>
          </div>
        </div>
      </div>
    </li>
  )
}

/**
 * @param {{
 *   projectId: string,
 *   autoOpen?: boolean,
 *   prepare: () => Promise<boolean>,   // saves pending edits first; false = blocked
 *   getRevision: () => number,
 *   onApplied: (result: { revision: number, pending: boolean }) => void,
 * }} props
 */
export default function AiProposalsPanel({ projectId, autoOpen = false, prepare, getRevision, onApplied }) {
  const [open, setOpen] = useState(autoOpen)
  const [view, setView] = useState(null)
  const [busy, setBusy] = useState(null)
  const [consent, setConsent] = useState(false)
  const [selected, setSelected] = useState(() => new Set())
  const alive = useRef(true)

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])

  const adopt = useCallback((next) => {
    if (!alive.current) return
    if (next?.error) {
      toast.error(next.error)
      return
    }
    setView(next)
    // Filling an empty field is preselected; replacing a human text never is.
    setSelected(new Set((next?.proposals ?? []).filter((proposal) => proposal.mode === "fill" && !proposal.check).map((proposal) => proposal.key)))
  }, [])

  /** Advances a running run until it settles (bounded: each call is ≤ 50 s). */
  const settle = useCallback(
    async (current) => {
      let next = current
      for (let index = 0; index < MAX_ADVANCES && next?.run?.status === "running" && alive.current; index += 1) {
        next = await advanceProjectAiAction(projectId, next.run.id)
        if (next?.error) break
        adopt(next)
      }
      return next
    },
    [projectId, adopt]
  )

  useEffect(() => {
    if (!open || view) return
    let cancelled = false
    projectAiViewAction(projectId).then(async (next) => {
      if (cancelled) return
      adopt(next)
      if (next?.run?.status === "running") {
        setBusy("run")
        await settle(next)
        if (alive.current) setBusy(null)
      }
    })
    return () => {
      cancelled = true
    }
  }, [open, view, projectId, adopt, settle])

  const groups = useMemo(() => {
    const map = new Map()
    for (const proposal of view?.proposals ?? []) {
      if (!map.has(proposal.group)) map.set(proposal.group, [])
      map.get(proposal.group).push(proposal)
    }
    return [...map.entries()]
  }, [view])

  const start = async () => {
    setBusy("run")
    try {
      if (!(await prepare())) {
        toast.error("Enregistrez d'abord vos modifications (conflit ou champ à corriger).")
        return
      }
      const next = await startProjectAiAction(projectId, getRevision(), { consentPrivate: consent })
      if (next?.error) return adopt(next)
      adopt(next)
      await settle(next)
    } finally {
      if (alive.current) setBusy(null)
    }
  }

  const resume = async () => {
    if (!view?.run) return
    setBusy("run")
    try {
      const next = await advanceProjectAiAction(projectId, view.run.id)
      adopt(next)
      await settle(next)
    } finally {
      if (alive.current) setBusy(null)
    }
  }

  const cancel = async () => {
    if (!view?.run) return
    setBusy("cancel")
    try {
      adopt(await cancelProjectAiAction(projectId, view.run.id))
    } finally {
      if (alive.current) setBusy(null)
    }
  }

  const apply = async () => {
    if (!view?.run || !selected.size) return
    setBusy("apply")
    try {
      if (!(await prepare())) {
        toast.error("Enregistrez d'abord vos modifications (conflit ou champ à corriger).")
        return
      }
      const result = await applyProjectAiAction(projectId, view.run.id, [...selected], getRevision())
      if (result?.error) {
        toast.error(result.error)
        return
      }
      toast.success(
        result.pending
          ? `${result.applied} champ(s) appliqué(s) en modification en attente : la page en ligne ne change qu'à la publication.`
          : `${result.applied} champ(s) appliqué(s). Relisez avant de publier.`,
        { duration: 7000 }
      )
      onApplied?.(result)
    } finally {
      if (alive.current) setBusy(null)
    }
  }

  const toggle = (key) =>
    setSelected((current) => {
      const next = new Set(current)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })

  if (!open) {
    return (
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-violet-200 bg-violet-50 px-4 py-3 text-sm text-violet-950 sm:px-5">
        <Sparkles size={16} aria-hidden="true" className="shrink-0" />
        <p className="min-w-0 grow basis-52">
          L&apos;IA peut proposer un texte à partir des dépôts GitHub liés. Vous choisissez champ par champ ce qui est appliqué.
        </p>
        <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>
          <Sparkles size={15} aria-hidden="true" />
          Rédiger avec l&apos;IA
        </Button>
      </div>
    )
  }

  const run = view?.run
  const scope = view?.scope
  const running = busy === "run" || run?.status === "running"
  const needsConsent = Boolean(scope?.hasPrivate)

  return (
    <section aria-labelledby="ai-panel-title" className="space-y-4 rounded-xl border border-violet-200 bg-violet-50/60 p-5 text-sm text-slate-800">
      <div className="flex flex-wrap items-center gap-3">
        <Sparkles size={18} aria-hidden="true" className="text-violet-700" />
        <h2 id="ai-panel-title" className="min-w-0 flex-1 text-base font-semibold text-slate-900">
          Rédaction assistée par l&apos;IA
        </h2>
        <Button variant="ghost" size="sm" onClick={() => setOpen(false)} aria-label="Fermer le panneau IA">
          <X size={15} aria-hidden="true" />
        </Button>
      </div>

      {!view && <p className="text-slate-600">Chargement…</p>}

      {view && !view.configured && (
        <p className="text-amber-900">L&apos;IA n&apos;est pas configurée : ajoutez GROQ_API_KEY dans les variables d&apos;environnement.</p>
      )}

      {scope && (
        <details className="rounded-lg border border-violet-200 bg-white p-3" open={!run}>
          <summary className="cursor-pointer font-medium text-slate-900">
            Données transmises à {scope.provider} ({scope.model})
          </summary>
          <ul className="mt-2 space-y-1">
            {scope.repos.map((repo) => (
              <li key={repo.fullName} className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs">{repo.fullName}</span>
                {repo.primary && <Badge tone="accent">Principal</Badge>}
                {repo.isPrivate && (
                  <Badge tone="warning">
                    <Lock size={11} aria-hidden="true" />
                    Privé
                  </Badge>
                )}
              </li>
            ))}
          </ul>
          <ul className="mt-2 list-disc space-y-0.5 pl-5 text-slate-600">
            {scope.sent.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-slate-500">Les secrets, fichiers .env et le code source complet ne sont jamais envoyés.</p>
        </details>
      )}

      {run && <StepList run={run} />}

      {run?.status === "failed" && (
        <p role="alert" className="flex items-start gap-2 text-red-800">
          <AlertTriangle size={15} aria-hidden="true" className="mt-0.5 shrink-0" />
          La rédaction a échoué : {run.error}
        </p>
      )}
      {run?.warning && run.status === "partial" && (
        <p role="status" className="flex items-start gap-2 text-amber-900">
          <AlertTriangle size={15} aria-hidden="true" className="mt-0.5 shrink-0" />
          {run.warning}
        </p>
      )}
      {view?.stale && run?.status !== "running" && (
        <p className="text-slate-600">La fiche a changé depuis cette rédaction : les propositions sont comparées à son contenu actuel.</p>
      )}

      {view?.configured && (
        <div className="flex flex-wrap items-center gap-3">
          {needsConsent && !running && (
            <label className="flex items-center gap-2 text-amber-950">
              <input type="checkbox" className="h-4 w-4 accent-violet-700" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
              J&apos;accepte que le contenu assaini du dépôt privé soit transmis au fournisseur IA.
            </label>
          )}
          {running ? (
            <>
              <span role="status" className="text-violet-900">
                Rédaction en cours…
              </span>
              {run && (
                <Button variant="ghost" size="sm" onClick={cancel} disabled={busy === "cancel"}>
                  Annuler
                </Button>
              )}
            </>
          ) : (
            <>
              {run?.status === "partial" && (
                <Button variant="secondary" size="sm" onClick={resume}>
                  <RefreshCw size={15} aria-hidden="true" />
                  Relancer la traduction
                </Button>
              )}
              <Button variant="secondary" size="sm" onClick={start} disabled={needsConsent && !consent}>
                <Sparkles size={15} aria-hidden="true" />
                {run ? "Régénérer" : "Lancer la rédaction"}
              </Button>
            </>
          )}
        </div>
      )}

      {groups.length > 0 && !running && (
        <div className="space-y-4">
          {groups.map(([group, proposals]) => (
            <fieldset key={group} className="space-y-2">
              <legend className="text-xs font-semibold uppercase tracking-wide text-slate-500">{group}</legend>
              <ul className="space-y-2">
                {proposals.map((proposal) => (
                  <ProposalRow
                    key={proposal.key}
                    proposal={proposal}
                    checked={selected.has(proposal.key)}
                    onToggle={() => toggle(proposal.key)}
                    applied={run?.appliedFields?.includes(proposal.key)}
                  />
                ))}
              </ul>
            </fieldset>
          ))}
          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={apply} disabled={!selected.size || busy === "apply"} pending={busy === "apply"} pendingLabel="Application…">
              Appliquer {selected.size} champ(s)
            </Button>
            <p className="text-xs text-slate-600">
              {view?.published ? "Fiche publiée : les champs choisis deviennent une modification en attente." : "Relisez toujours le résultat : l'IA peut se tromper."}
            </p>
          </div>
        </div>
      )}
      {run && ["ready", "partial", "applied"].includes(run.status) && !groups.length && !running && (
        <p className="text-slate-600">Aucune proposition : la fiche contient déjà ce que l&apos;IA a rédigé.</p>
      )}
    </section>
  )
}
