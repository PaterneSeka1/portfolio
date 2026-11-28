"use client"

import { useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import toast from "react-hot-toast"
import { RefreshCw, WifiOff } from "lucide-react"
import { PWA_SCOPE, PWA_SW_URL } from "../../../lib/pwa/config"
import { applyUpdate, detectPlatform, isStandalone, pwa, setPwaState, usePwa } from "./store"

const UPDATE_CHECK_INTERVAL = 30 * 60 * 1000

function UpdateToast({ id }) {
  return (
    <div className="flex items-center gap-3">
      <RefreshCw size={18} aria-hidden="true" className="shrink-0 text-accent" />
      <p className="text-sm text-navy">Une nouvelle version de PS Admin est disponible.</p>
      <button
        type="button"
        className="admin-press shrink-0 rounded-lg bg-navy px-3 py-2 text-sm font-semibold text-white"
        onClick={() => {
          if (pwa.busy.size > 0) {
            toast.error("Enregistrez d'abord vos modifications ou attendez la fin des envois.", { id: "update-busy" })
            return
          }
          toast.dismiss(id)
          applyUpdate()
        }}
      >
        Recharger
      </button>
    </div>
  )
}

/**
 * Mounted once by app/admin/layout.jsx (login included, public pages never):
 * registers the Service Worker, follows updates, the install prompt and the
 * network state. Never asks for anything on its own (no install popup, no
 * notification permission request).
 */
export default function PwaRuntime() {
  const router = useRouter()
  const { online, updateReady } = usePwa()
  const lastCheck = useRef(0)
  const wasOffline = useRef(false)

  useEffect(() => {
    setPwaState({
      platform: detectPlatform(),
      installed: isStandalone(),
      online: navigator.onLine,
      pushSupported: "serviceWorker" in navigator && "PushManager" in window && "Notification" in window,
      ready: true,
    })

    const onBeforeInstall = (event) => {
      event.preventDefault()
      pwa.installEvent = event
      if (!isStandalone()) setPwaState({ canInstall: true })
    }
    const onInstalled = () => {
      pwa.installEvent = null
      setPwaState({ canInstall: false, installed: true })
      toast.success("PS Admin est installée sur cet appareil.")
    }
    const onOnline = () => setPwaState({ online: true })
    const onOffline = () => setPwaState({ online: false })
    // A page restored from the back/forward cache could show private data after a logout:
    // reload it so the server checks the session again.
    const onPageShow = (event) => {
      if (event.persisted) window.location.reload()
    }
    const standaloneQuery = window.matchMedia?.("(display-mode: standalone)")
    const onDisplayMode = () => setPwaState({ installed: isStandalone() })

    window.addEventListener("beforeinstallprompt", onBeforeInstall)
    window.addEventListener("appinstalled", onInstalled)
    window.addEventListener("online", onOnline)
    window.addEventListener("offline", onOffline)
    window.addEventListener("pageshow", onPageShow)
    standaloneQuery?.addEventListener?.("change", onDisplayMode)
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall)
      window.removeEventListener("appinstalled", onInstalled)
      window.removeEventListener("online", onOnline)
      window.removeEventListener("offline", onOffline)
      window.removeEventListener("pageshow", onPageShow)
      standaloneQuery?.removeEventListener?.("change", onDisplayMode)
    }
  }, [])

  // Service Worker registration and updates.
  useEffect(() => {
    if (!("serviceWorker" in navigator) || !window.isSecureContext) {
      setPwaState({ sw: "unsupported" })
      return
    }
    let cancelled = false
    const markWaiting = (registration) => {
      if (registration.waiting && navigator.serviceWorker.controller) setPwaState({ updateReady: true })
    }
    const onControllerChange = () => {
      if (window.__psAdminReloadOnControllerChange) {
        window.__psAdminReloadOnControllerChange = false
        window.location.reload()
      }
    }
    navigator.serviceWorker.addEventListener("controllerchange", onControllerChange)

    setPwaState({ sw: "registering" })
    navigator.serviceWorker
      .register(PWA_SW_URL, { scope: PWA_SCOPE, updateViaCache: "none" })
      .then((registration) => {
        if (cancelled) return
        pwa.registration = registration
        lastCheck.current = Date.now()
        setPwaState({ sw: "ready" })
        markWaiting(registration)
        registration.addEventListener("updatefound", () => {
          const installing = registration.installing
          installing?.addEventListener("statechange", () => {
            if (installing.state === "installed") markWaiting(registration)
          })
        })
      })
      .catch(() => !cancelled && setPwaState({ sw: "error" }))

    // An installed app may stay open for days: look for a new version when it comes back.
    const onVisible = () => {
      if (document.visibilityState !== "visible" || !pwa.registration) return
      if (Date.now() - lastCheck.current < UPDATE_CHECK_INTERVAL) return
      lastCheck.current = Date.now()
      pwa.registration.update().catch(() => undefined)
    }
    document.addEventListener("visibilitychange", onVisible)
    return () => {
      cancelled = true
      navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange)
      document.removeEventListener("visibilitychange", onVisible)
    }
  }, [])

  useEffect(() => {
    if (updateReady) toast.custom((t) => <div className="admin-toast-card"><UpdateToast id={t.id} /></div>, { id: "pwa-update", duration: Infinity })
  }, [updateReady])

  useEffect(() => {
    if (!online) {
      wasOffline.current = true
      return
    }
    if (wasOffline.current) {
      wasOffline.current = false
      toast.success("Connexion rétablie.", { id: "network" })
      router.refresh()
    }
  }, [online, router])

  if (online) return null
  return (
    <div role="status" className="admin-offline-banner">
      <WifiOff size={16} aria-hidden="true" className="shrink-0" />
      <span>Hors connexion — les données ne sont pas disponibles et rien ne peut être enregistré.</span>
    </div>
  )
}
