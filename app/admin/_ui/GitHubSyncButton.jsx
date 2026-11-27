"use client"

import { useCallback, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import toast from "react-hot-toast"
import { RefreshCw } from "lucide-react"
import { Button } from "./primitives"
import { syncGitHubAction } from "../../../lib/actions/github"

const PHASES = {
  identity: "Vérification du compte",
  repositories: "Lecture des dépôts",
  contributions: "Recherche des contributions",
  next_account: "Compte suivant",
  enrich: "Analyse des dépôts",
  reconcile: "Préparation des candidats",
  done: "Terminé",
}

function progressLabel(run) {
  if (!run) return "Synchronisation…"
  const phase = PHASES[run.phase] ?? "Synchronisation"
  const p = run.progress ?? {}
  if (run.phase === "contributions" && p.years) return `${phase} (${Math.min(p.yearIndex + 1, p.years)}/${p.years} années)`
  if (run.phase === "enrich" && p.enrichLeft !== null) return `${phase} (${p.enrichLeft} restant${p.enrichLeft > 1 ? "s" : ""})`
  return `${phase}…`
}

function summary(run) {
  const c = run?.counters ?? {}
  const found = (c.discoveriesNew ?? 0) + (c.candidatesNew ?? 0)
  const parts = []
  parts.push(found ? `${found} nouveau${found > 1 ? "x" : ""} projet${found > 1 ? "s" : ""} détecté${found > 1 ? "s" : ""}` : "Aucun nouveau projet")
  if (c.autoLinked) parts.push(`${c.autoLinked} associé${c.autoLinked > 1 ? "s" : ""} à une fiche existante`)
  if (c.changes) parts.push(`${c.changes} changement${c.changes > 1 ? "s" : ""} à examiner`)
  return parts.join(" · ")
}

/**
 * « Synchroniser GitHub »: runs the sync slice by slice (each call is a few
 * seconds), with a single toast updated in place — not one per step.
 */
export default function GitHubSyncButton({ variant = "secondary", size = "md", label = "Synchroniser GitHub", disabled }) {
  const router = useRouter()
  const [running, setRunning] = useState(false)
  const stopRef = useRef(false)

  const sync = useCallback(async () => {
    setRunning(true)
    stopRef.current = false
    const id = toast.loading("Synchronisation GitHub…")
    try {
      for (let slice = 0; slice < 120 && !stopRef.current; slice += 1) {
        const result = await syncGitHubAction()
        if (result.reason === "no_account") {
          toast.error("Connectez d'abord un compte GitHub dans Paramètres.", { id })
          return
        }
        if (result.reason === "rate_limited") {
          const at = result.run?.progress?.retryAt ? new Date(result.run.progress.retryAt) : null
          toast(`Quota GitHub atteint : reprise automatique ${at ? `vers ${at.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}` : "plus tard"}. Les résultats déjà obtenus sont enregistrés.`, { id, icon: "⏳", duration: 8000 })
          router.refresh()
          return
        }
        if (result.busy) {
          toast.loading("Une synchronisation est déjà en cours, attente…", { id })
          await new Promise((resolve) => setTimeout(resolve, 2500))
          continue
        }
        if (result.done) {
          const errors = result.run?.errors?.length ?? 0
          if (errors) toast(`${summary(result.run)}. Synchronisation partielle : ${errors} point${errors > 1 ? "s" : ""} à vérifier dans Paramètres.`, { id, icon: "⚠️", duration: 8000 })
          else toast.success(summary(result.run), { id, duration: 6000 })
          router.refresh()
          return
        }
        toast.loading(progressLabel(result.run), { id })
      }
      toast("La synchronisation continue en arrière-plan (tâche planifiée).", { id, icon: "ℹ️" })
    } catch {
      toast.error("La synchronisation a été interrompue (réseau ou serveur). Relancez-la : elle reprendra où elle s'est arrêtée.", { id, duration: 8000 })
    } finally {
      setRunning(false)
    }
  }, [router])

  return (
    <Button variant={variant} size={size} onClick={sync} pending={running} pendingLabel="Synchronisation…" disabled={disabled} aria-live="polite">
      <RefreshCw size={16} aria-hidden="true" />
      {label}
    </Button>
  )
}
