"use client"

import { useRef, useState } from "react"
import { createPortal } from "react-dom"
import { Download, PlusSquare, Share, X } from "lucide-react"
import toast from "react-hot-toast"
import { promptInstall, usePwa } from "./store"
import { useDialogBehaviour } from "../_ui/overlays"

/**
 * How PS Admin can be installed here:
 * - "prompt": Chrome / Edge (Android, Windows, macOS, Linux) offered an install prompt;
 * - "ios": Safari on iPhone / iPad — Share → "Sur l'écran d'accueil" (no prompt API);
 * - "installed": already running as an installed app;
 * - "unavailable": not supported or not offered (Firefox desktop, already installed elsewhere…).
 */
export function useInstallMode() {
  const { canInstall, installed, platform, ready } = usePwa()
  if (!ready) return "unavailable"
  if (installed) return "installed"
  if (canInstall) return "prompt"
  if (platform === "ios") return "ios"
  return "unavailable"
}

function IosInstructions({ open, onClose }) {
  const panelRef = useRef(null)
  useDialogBehaviour(open, onClose, panelRef)
  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-70 flex items-end justify-center p-3 sm:items-center" style={{ paddingBottom: "max(0.75rem, calc(var(--safe-bottom) + 0.5rem))" }}>
      <div className="admin-backdrop absolute inset-0 bg-navy/45" onClick={onClose} aria-hidden="true" />
      <div ref={panelRef} role="dialog" aria-modal="true" aria-labelledby="ios-install-title" className="admin-dialog relative w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <h2 id="ios-install-title" className="font-heading text-lg font-semibold text-navy">
            Installer PS Admin sur l&apos;iPhone
          </h2>
          <button type="button" onClick={onClose} aria-label="Fermer" className="admin-press -mr-2 -mt-1 inline-flex h-10 w-10 items-center justify-center rounded-full text-navy/60 hover:bg-navy/5">
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <ol className="mt-4 space-y-3 text-sm text-navy/80">
          <li className="flex gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent/10 font-semibold text-accent">1</span>
            <span>
              Touchez <Share size={16} className="mx-0.5 inline align-[-3px] text-accent" aria-label="le bouton Partager" /> dans la barre de Safari.
            </span>
          </li>
          <li className="flex gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent/10 font-semibold text-accent">2</span>
            <span>
              Choisissez <PlusSquare size={16} className="mx-0.5 inline align-[-3px]" aria-hidden="true" /> <strong>Sur l&apos;écran d&apos;accueil</strong>.
            </span>
          </li>
          <li className="flex gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent/10 font-semibold text-accent">3</span>
            <span>
              Touchez <strong>Ajouter</strong>, puis ouvrez PS Admin depuis son icône.
            </span>
          </li>
        </ol>
        <p className="mt-4 rounded-lg bg-gray-50 px-3 py-2.5 text-xs leading-relaxed text-navy/65">
          iOS 16.4 ou plus récent est nécessaire pour les notifications : elles ne fonctionnent que dans l&apos;application installée. Vous vous reconnecterez une fois dans l&apos;application (sessions séparées de Safari).
        </p>
      </div>
    </div>,
    document.body
  )
}

/** Install action: renders nothing when installation is not possible here. */
export function InstallButton({ className, children, onDone }) {
  const mode = useInstallMode()
  const [ios, setIos] = useState(false)
  if (mode !== "prompt" && mode !== "ios") return null

  const onClick = async () => {
    if (mode === "ios") {
      setIos(true)
      return
    }
    const outcome = await promptInstall()
    if (outcome === "dismissed") toast("Installation annulée. Vous pourrez l'installer plus tard depuis Paramètres.", { icon: "ℹ️" })
    onDone?.(outcome)
  }

  return (
    <>
      <button type="button" onClick={onClick} className={className}>
        <Download size={18} aria-hidden="true" />
        {children ?? "Installer l'application"}
      </button>
      <IosInstructions open={ios} onClose={() => setIos(false)} />
    </>
  )
}
