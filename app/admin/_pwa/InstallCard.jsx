"use client"

import { useSyncExternalStore } from "react"
import { Smartphone, X } from "lucide-react"
import { InstallButton, useInstallMode } from "./InstallPrompt"
import { prefs } from "./store"

const DISMISS_KEY = "install-card-dismissed-at"
const DISMISS_DAYS = 30
const EVENT = "ps-admin:install-card"

function subscribe(listener) {
  window.addEventListener(EVENT, listener)
  return () => window.removeEventListener(EVENT, listener)
}
const readDismissed = () => {
  const at = Number(prefs.get(DISMISS_KEY, 0))
  return Boolean(at) && Date.now() - at < DISMISS_DAYS * 86400_000
}

/**
 * Discreet, dismissible suggestion on the dashboard only (never a popup, never
 * on public pages). Hidden when already installed, when installation is not
 * possible here, or for 30 days after « Plus tard ».
 */
export default function InstallCard() {
  const mode = useInstallMode()
  const dismissed = useSyncExternalStore(subscribe, readDismissed, () => true)
  if (dismissed || (mode !== "prompt" && mode !== "ios")) return null

  const dismiss = () => {
    prefs.set(DISMISS_KEY, Date.now())
    window.dispatchEvent(new Event(EVENT))
  }

  return (
    <aside aria-label="Installer PS Admin" className="admin-page-enter mt-5 flex items-start gap-3 rounded-xl border border-accent/20 bg-accent/5 p-4 lg:mt-6">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent">
        <Smartphone size={20} aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-navy">Installer PS Admin</p>
        <p className="mt-0.5 text-[13px] text-navy/70">Ouvrez l&apos;administration depuis une icône, en plein écran, et recevez les notifications.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <InstallButton className="admin-press inline-flex h-9 items-center gap-2 rounded-lg bg-navy px-3 text-sm font-semibold text-white hover:bg-institutional [&>svg]:h-4 [&>svg]:w-4">
            Installer
          </InstallButton>
          <button type="button" onClick={dismiss} className="admin-press inline-flex h-9 items-center rounded-lg px-3 text-sm font-medium text-navy/70 hover:bg-navy/5">
            Plus tard
          </button>
        </div>
      </div>
      <button type="button" onClick={dismiss} aria-label="Masquer cette suggestion" className="admin-press -mr-1 -mt-1 inline-flex h-9 w-9 items-center justify-center rounded-lg text-navy/50 hover:bg-navy/5">
        <X size={18} aria-hidden="true" />
      </button>
    </aside>
  )
}
