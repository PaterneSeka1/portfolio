"use client"

import { useEffect, useState } from "react"
import toast from "react-hot-toast"
import { CheckCircle2, RefreshCw, ShieldCheck, Smartphone } from "lucide-react"
import { Badge, Button, Card, CardHeader, buttonClass } from "../../_ui/primitives"
import { InstallButton, useInstallMode } from "../../_pwa/InstallPrompt"
import { applyUpdate, pwa, usePwa } from "../../_pwa/store"

const PLATFORM = { ios: "iPhone / iPad", android: "Android", desktop: "Ordinateur", other: "Autre appareil" }

function askVersion() {
  return new Promise((resolve) => {
    const worker = navigator.serviceWorker?.controller
    if (!worker) return resolve(null)
    const channel = new MessageChannel()
    const timer = setTimeout(() => resolve(null), 1500)
    channel.port1.onmessage = (event) => {
      clearTimeout(timer)
      resolve(event.data?.version ?? null)
    }
    worker.postMessage({ type: "GET_VERSION" }, [channel.port2])
  })
}

/** Installation, version and updates of the PS Admin application on this device. */
export default function ApplicationPanel() {
  const { sw, updateReady, platform, installed, ready } = usePwa()
  const installMode = useInstallMode()
  const [version, setVersion] = useState(null)
  const [checking, setChecking] = useState(false)

  useEffect(() => {
    if (sw === "ready") askVersion().then(setVersion)
  }, [sw])

  const checkUpdate = async () => {
    if (!pwa.registration) return
    setChecking(true)
    try {
      await pwa.registration.update()
      if (!pwa.registration.installing && !pwa.registration.waiting) toast.success("PS Admin est à jour.")
    } catch {
      toast.error("Vérification impossible (connexion).")
    } finally {
      setChecking(false)
    }
  }

  return (
    <Card id="application" className="scroll-mt-36 lg:scroll-mt-24" aria-labelledby="application-title">
      <CardHeader
        id="application-title"
        title="Application PS Admin"
        description="L'administration s'installe comme une application sur téléphone et ordinateur, avec le même compte."
        actions={ready && (installed ? <Badge tone="success" dot>Installée</Badge> : <Badge tone="neutral" dot>Navigateur</Badge>)}
      />
      <div className="space-y-4 px-5 py-5 text-sm sm:px-6">
        <dl className="grid gap-4 sm:grid-cols-3">
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-navy/70">Appareil</dt>
            <dd className="mt-0.5 text-navy">{ready ? PLATFORM[platform] : "…"}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-navy/70">Mode</dt>
            <dd className="mt-0.5 text-navy">{installed ? "Application installée" : "Onglet de navigateur"}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-navy/70">Version du service</dt>
            <dd className="mt-0.5 text-navy">{sw === "unsupported" ? "Non pris en charge" : version ?? (sw === "ready" ? "Active" : "…")}</dd>
          </div>
        </dl>

        <div className="flex flex-wrap gap-2">
          {(installMode === "prompt" || installMode === "ios") && <InstallButton className={buttonClass({ variant: "primary" })} />}
          {installMode === "installed" && (
            <p className="inline-flex items-center gap-2 text-emerald-700">
              <CheckCircle2 size={16} aria-hidden="true" />
              Ouverte depuis l&apos;application installée.
            </p>
          )}
          {installMode === "unavailable" && !installed && (
            <p className="inline-flex items-center gap-2 text-navy/70">
              <Smartphone size={16} aria-hidden="true" />
              Installation proposée par Chrome, Edge (Android, Windows, macOS, Linux) et Safari (iPhone, iPad). Si elle est déjà installée, ouvrez-la depuis son icône.
            </p>
          )}
          {updateReady ? (
            <Button variant="accent" onClick={applyUpdate}>
              <RefreshCw size={16} aria-hidden="true" />
              Installer la nouvelle version
            </Button>
          ) : (
            sw === "ready" && (
              <Button variant="secondary" onClick={checkUpdate} pending={checking} pendingLabel="Vérification…">
                <RefreshCw size={16} aria-hidden="true" />
                Rechercher une mise à jour
              </Button>
            )
          )}
        </div>

        <p className="flex gap-2.5 rounded-lg bg-gray-50 px-3.5 py-3 text-xs leading-relaxed text-navy/70">
          <ShieldCheck size={16} aria-hidden="true" className="mt-px shrink-0 text-emerald-600" />
          Aucune donnée privée n&apos;est conservée sur l&apos;appareil : seules les icônes de l&apos;application sont mises en cache. Sans connexion, un écran générique s&apos;affiche ; connexion, publication et envois reprennent avec le réseau. Les mises à jour s&apos;installent sans réinstaller l&apos;application.
        </p>
      </div>
    </Card>
  )
}
