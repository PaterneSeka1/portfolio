"use client"

import { useActionState, useEffect, useRef, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import toast from "react-hot-toast"
import { Download, FileJson, Upload } from "lucide-react"
import { Button, Card, CardHeader, TextInput, buttonClass } from "../../_ui/primitives"
import { ConfirmDialog } from "../../_ui/overlays"
import { exportDataAction, importDataAction } from "@/features/settings/actions"
import { changePasswordAction } from "@/server/auth/actions"
import LogoutButton from "../../_pwa/LogoutButton"
import RevokeSessions from "./RevokeSessions"

function ExportPanel() {
  const [pending, start] = useTransition()
  const download = () =>
    start(async () => {
      try {
        const data = await exportDataAction()
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" })
        const url = URL.createObjectURL(blob)
        const link = document.createElement("a")
        link.href = url
        link.download = `portfolio-export-${data.exportedAt.slice(0, 10)}.json`
        link.click()
        URL.revokeObjectURL(url)
        toast.success("Export téléchargé.")
      } catch {
        toast.error("L'export a échoué. Réessayez.")
      }
    })
  return (
    <Button variant="secondary" onClick={download} pending={pending} pendingLabel="Préparation…">
      <Download size={16} aria-hidden="true" />
      Télécharger l&apos;export (JSON)
    </Button>
  )
}

function PasswordForm() {
  const [state, formAction, isPending] = useActionState(changePasswordAction, null)
  const formRef = useRef(null)
  const errors = state?.fieldErrors ?? {}

  useEffect(() => {
    if (!state?.at) return
    if (state.error) toast.error(state.error)
    else {
      toast.success(state.message)
      formRef.current?.reset()
    }
  }, [state])

  return (
    <form ref={formRef} action={formAction} noValidate className="space-y-4">
      <TextInput name="current" type="password" autoComplete="current-password" label="Mot de passe actuel" required error={errors.current} />
      <TextInput
        name="next"
        type="password"
        autoComplete="new-password"
        label="Nouveau mot de passe"
        description="12 caractères minimum."
        required
        error={errors.next}
      />
      <TextInput name="confirm" type="password" autoComplete="new-password" label="Confirmer le nouveau mot de passe" required error={errors.confirm} />
      <Button type="submit" variant="secondary" pending={isPending} pendingLabel="Modification…">
        Changer le mot de passe
      </Button>
    </form>
  )
}

function ImportPanel() {
  const router = useRouter()
  const [state, formAction, isPending] = useActionState(importDataAction, null)
  const [file, setFile] = useState(null)
  const [confirming, setConfirming] = useState(false)
  const [mode, setMode] = useState("preview")
  const formRef = useRef(null)
  // The plan shown and the "Importer" button belong to the file that was checked, not to a newer choice.
  const [checkedFile, setCheckedFile] = useState(null)
  const preview = state?.preview && checkedFile === file ? state : null

  useEffect(() => {
    if (!state?.at || state.preview) return
    if (state.error) toast.error(state.error)
    else {
      toast.success(state.message)
      router.refresh()
    }
  }, [state, router])

  const [, startImport] = useTransition()
  /**
   * Sends the file kept in state, not the form: React resets a form after each action, so after
   * "Vérifier le fichier" the file input is empty and "Importer" would send no file at all.
   */
  const submit = (value) => {
    if (!file) return
    setMode(value)
    if (value === "preview") setCheckedFile(file)
    const data = new FormData()
    data.set("mode", value)
    data.set("file", file)
    startImport(() => formAction(data))
  }

  return (
    <form ref={formRef} onSubmit={(event) => event.preventDefault()} className="space-y-3">
      <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-dashed border-gray-300 bg-gray-50/60 px-4 py-3 text-sm text-navy/70 hover:border-accent focus-within:ring-2 focus-within:ring-accent/30">
        <FileJson size={18} aria-hidden="true" className="shrink-0 text-navy/65" />
        <span className="min-w-0 flex-1 truncate">{file ? file.name : "Choisir un fichier d'export (.json)"}</span>
        <input type="file" name="file" accept="application/json,.json" className="sr-only" onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
      </label>
      {state?.error && (
        <div role="alert" className="text-sm text-red-700">
          <p>{state.error}</p>
          {state.issues?.length > 0 && (
            <ul className="mt-1 list-disc space-y-0.5 pl-5 text-xs">
              {state.issues.slice(0, 10).map((issue) => (
                <li key={issue}>{issue}</li>
              ))}
            </ul>
          )}
        </div>
      )}
      {preview && (
        <div role="status" className="rounded-lg border border-gray-200 bg-white p-3 text-sm">
          <p className="font-medium text-navy">Fichier valide. Contenu qui sera remplacé :</p>
          <table className="mt-2 w-full text-left text-xs">
            <thead className="text-navy/65">
              <tr>
                <th className="py-1 font-medium">Élément</th>
                <th className="py-1 font-medium">Actuel</th>
                <th className="py-1 font-medium">Après import</th>
              </tr>
            </thead>
            <tbody>
              {preview.summary.map((row) => (
                <tr key={row.key} className="border-t border-gray-100">
                  <td className="py-1">{row.label}</td>
                  <td className="py-1">{row.current ?? "—"}</td>
                  <td className="py-1">{row.incoming}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {preview.warnings?.length > 0 && (
            <ul className="mt-2 list-disc space-y-0.5 pl-5 text-xs text-amber-800">
              {preview.warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          )}
          <p className="mt-2 text-xs text-navy/60">L&apos;export contient des références de fichiers, pas les fichiers eux-mêmes : gardez une sauvegarde du stockage.</p>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" disabled={!file} pending={isPending && mode === "preview"} pendingLabel="Vérification…" onClick={() => submit("preview")}>
          <FileJson size={16} aria-hidden="true" />
          Vérifier le fichier
        </Button>
        <Button variant="danger" disabled={!file || !preview} pending={isPending && mode === "apply"} pendingLabel="Import en cours…" onClick={() => setConfirming(true)}>
          <Upload size={16} aria-hidden="true" />
          Importer
        </Button>
      </div>
      <ConfirmDialog
        open={confirming}
        title="Remplacer tout le contenu ?"
        description="Le profil, les réalisations, l'expérience, l'expertise et les technologies seront remplacés par ceux du fichier. Téléchargez d'abord un export si vous voulez pouvoir revenir en arrière."
        confirmLabel="Remplacer le contenu"
        onCancel={() => setConfirming(false)}
        onConfirm={() => {
          setConfirming(false)
          submit("apply")
        }}
      />
    </form>
  )
}

export function BackupCard() {
  return (
    <Card id="sauvegardes" className="scroll-mt-20" aria-labelledby="backup">
      <CardHeader id="backup" title="Sauvegardes" description="Fichier JSON avec le profil, les réalisations, l'expérience, l'expertise, les technologies et le référencement." />
      <div className="space-y-6 px-5 py-5 sm:px-6">
        <div>
          <p className="mb-2 text-sm font-medium text-navy">Exporter</p>
          <ExportPanel />
        </div>
        <div className="border-t border-gray-100 pt-5">
          <p className="mb-2 text-sm font-medium text-navy">Restaurer un export</p>
          <ImportPanel />
        </div>
      </div>
    </Card>
  )
}

export function AccountCard({ email, remember = false }) {
  return (
    <Card id="compte" className="scroll-mt-20" aria-labelledby="account">
      <CardHeader id="account" title="Compte" />
      <dl className="grid gap-4 px-5 py-5 text-sm sm:grid-cols-2 sm:px-6">
        <div className="min-w-0">
          <dt className="text-xs font-medium text-navy/70">Connecté en tant que</dt>
          <dd className="mt-0.5 break-all text-navy">{email}</dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-navy/70">Durée de session sur cet appareil</dt>
          <dd className="mt-0.5 text-navy/85">{remember ? "30 jours (« Rester connecté »)" : "12 heures"}</dd>
        </div>
      </dl>
      <div className="border-t border-gray-100 px-5 py-5 sm:px-6">
        <p className="mb-3 text-sm font-medium text-navy">Changer le mot de passe</p>
        <div className="max-w-md">
          <PasswordForm />
        </div>
      </div>
      <div className="border-t border-gray-100 px-5 py-4 sm:px-6">
        <LogoutButton className={buttonClass({ variant: "secondary" })} label="Se déconnecter" />
      </div>
    </Card>
  )
}

/** Destructive account actions, kept apart from the everyday ones. */
export function SecurityCard() {
  return (
    <Card id="securite" className="scroll-mt-20" aria-labelledby="security">
      <CardHeader id="security" title="Sécurité" description="Chaque navigateur et chaque application installée a sa propre session." />
      <div className="flex flex-col gap-3 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p className="text-sm text-navy/75">Téléphone perdu ou session oubliée sur un autre appareil : fermez toutes les sessions, celle-ci comprise.</p>
        <div className="shrink-0">
          <RevokeSessions />
        </div>
      </div>
    </Card>
  )
}
