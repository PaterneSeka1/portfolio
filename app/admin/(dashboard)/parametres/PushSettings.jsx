"use client"

import { useCallback, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import toast from "react-hot-toast"
import { Bell, BellOff, BellRing, Info, Laptop, Loader2, Send, Smartphone, Trash2 } from "lucide-react"
import { Badge, Button, Card, CardHeader, IconButton, Toggle } from "../../_ui/primitives"
import { usePwa } from "../../_pwa/store"
import { formatRelative } from "../../../../lib/format-admin"
import {
  getPushDeviceAction,
  revokePushDeviceAction,
  sendTestPushAction,
  subscribePushAction,
  unsubscribePushAction,
  updatePushCategoriesAction,
} from "../../../../lib/actions/push"

const CATEGORIES = [
  { key: "messages", label: "Messages", description: "Nouveau message reçu depuis le formulaire de contact." },
  { key: "github", label: "GitHub", description: "Nouveaux projets ou collaborations détectés, synchronisation à vérifier, connexion à renouveler." },
  { key: "admin", label: "Administration", description: "Échec important d'une opération nécessitant votre intervention." },
]

function urlBase64ToUint8Array(base64) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4)
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"))
  return Uint8Array.from(raw, (char) => char.charCodeAt(0))
}

/** "Android · Chrome", "iPhone · Safari"… — never the full user agent. */
function deviceLabel() {
  const ua = navigator.userAgent
  const os = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? "iPad" : /Android/.test(ua) ? "Android" : /Windows/.test(ua) ? "Windows" : /Macintosh/.test(ua) ? "Mac" : /Linux|CrOS/.test(ua) ? "Linux" : "Appareil"
  const browser = /Edg\//.test(ua) ? "Edge" : /SamsungBrowser/.test(ua) ? "Samsung Internet" : /Firefox\//.test(ua) ? "Firefox" : /OPR\//.test(ua) ? "Opera" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "Navigateur"
  const installed = window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone
  return `${os} · ${browser}${installed ? " (app)" : ""}`
}

const STATUS = {
  unsupported: { tone: "neutral", label: "Non pris en charge" },
  "ios-install": { tone: "warning", label: "Installation requise" },
  unconfigured: { tone: "neutral", label: "Non configurées" },
  denied: { tone: "danger", label: "Bloquées" },
  off: { tone: "neutral", label: "Désactivées" },
  on: { tone: "success", label: "Activées" },
}

export default function PushSettings({ configured, publicKey, devices }) {
  const router = useRouter()
  const { pushSupported, platform, installed, ready, online } = usePwa()
  const [permission, setPermission] = useState("default")
  const [subscription, setSubscription] = useState(null)
  const [currentId, setCurrentId] = useState(null)
  const [categories, setCategories] = useState(CATEGORIES.map((c) => c.key))
  const [busy, setBusy] = useState(null)
  const [checked, setChecked] = useState(false)

  // Current state of this device; re-syncs a subscription the server forgot (expiry, reinstall).
  const refresh = useCallback(async () => {
    if (!("Notification" in window) || !("serviceWorker" in navigator)) {
      setChecked(true)
      return
    }
    setPermission(Notification.permission)
    const registration = await navigator.serviceWorker.getRegistration("/admin")
    const current = await registration?.pushManager?.getSubscription()
    setSubscription(current ?? null)
    if (current) {
      const state = await getPushDeviceAction(current.endpoint).catch(() => null)
      if (state?.subscribed) {
        setCurrentId(state.id)
        setCategories(state.categories)
      } else if (state && Notification.permission === "granted" && configured) {
        const result = await subscribePushAction(current.toJSON(), { categories, label: deviceLabel() }).catch(() => null)
        if (result?.success) router.refresh()
      }
    }
    setChecked(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [configured, router])

  useEffect(() => {
    if (!ready) return
    // Reads the browser push state (external system) after the commit, not during it.
    let cancelled = false
    Promise.resolve().then(() => {
      if (!cancelled) refresh()
    })
    return () => {
      cancelled = true
    }
  }, [ready, refresh])

  const status = !ready || !checked
    ? null
    : platform === "ios" && !installed
      ? "ios-install"
      : !pushSupported
        ? "unsupported"
        : !configured
          ? "unconfigured"
          : permission === "denied"
            ? "denied"
            : subscription && currentId
              ? "on"
              : "off"

  const enable = async () => {
    setBusy("enable")
    try {
      // Asked only after this explicit tap, never on opening.
      const result = await Notification.requestPermission()
      setPermission(result)
      if (result !== "granted") {
        toast.error(result === "denied" ? "Notifications refusées. Vous pouvez les réautoriser dans les réglages du navigateur." : "Autorisation non accordée.")
        return
      }
      const registration = await navigator.serviceWorker.ready
      const sub = (await registration.pushManager.getSubscription()) ?? (await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(publicKey) }))
      const saved = await subscribePushAction(sub.toJSON(), { categories, label: deviceLabel() })
      if (saved?.error) {
        toast.error(saved.error)
        return
      }
      toast.success("Notifications activées sur cet appareil.")
      await refresh()
      router.refresh()
    } catch {
      toast.error("Activation impossible sur ce navigateur. Vérifiez qu'il autorise les notifications.")
    } finally {
      setBusy(null)
    }
  }

  const disable = async () => {
    if (!subscription) return
    setBusy("disable")
    try {
      await unsubscribePushAction(subscription.endpoint)
      await subscription.unsubscribe().catch(() => undefined)
      setSubscription(null)
      setCurrentId(null)
      toast.success("Notifications désactivées sur cet appareil.")
      router.refresh()
    } catch {
      toast.error("La désactivation n'a pas abouti. Réessayez.")
    } finally {
      setBusy(null)
    }
  }

  const toggleCategory = async (key, on) => {
    const next = on ? [...new Set([...categories, key])] : categories.filter((c) => c !== key)
    setCategories(next)
    if (!subscription || !currentId) return
    const result = await updatePushCategoriesAction(subscription.endpoint, next).catch(() => ({ error: "Préférence non enregistrée (connexion)." }))
    if (result?.error) toast.error(result.error)
  }

  const test = async () => {
    if (!subscription) return
    setBusy("test")
    const result = await sendTestPushAction(subscription.endpoint).catch(() => ({ error: "Envoi impossible (connexion)." }))
    setBusy(null)
    if (result?.error) toast.error(result.error)
    else toast.success("Notification de test envoyée à cet appareil.")
  }

  const revoke = async (id) => {
    const result = await revokePushDeviceAction(id).catch(() => null)
    if (!result?.success) {
      toast.error("Révocation impossible. Réessayez.")
      return
    }
    if (id === currentId) {
      await subscription?.unsubscribe().catch(() => undefined)
      setSubscription(null)
      setCurrentId(null)
    }
    toast.success("Appareil retiré des notifications.")
    router.refresh()
  }

  const meta = status ? STATUS[status] : null

  return (
    <Card id="notifications" className="scroll-mt-36 lg:scroll-mt-24" aria-labelledby="notifications-title">
      <CardHeader
        id="notifications-title"
        title="Notifications"
        description="Soyez prévenu des messages et des projets GitHub détectés, même application fermée (selon le système et le navigateur)."
        actions={meta ? <Badge tone={meta.tone} dot>{meta.label}</Badge> : <Loader2 size={16} aria-hidden="true" className="animate-spin text-navy/40" />}
      />
      <div className="space-y-5 px-5 py-5 sm:px-6">
        {status === "ios-install" && (
          <p className="flex gap-2.5 rounded-lg bg-amber-50 px-3.5 py-3 text-sm text-amber-900">
            <Info size={18} aria-hidden="true" className="mt-px shrink-0" />
            Sur iPhone et iPad, les notifications ne fonctionnent que dans l&apos;application installée (iOS 16.4 ou plus récent) : ajoutez PS Admin à l&apos;écran d&apos;accueil depuis Safari, ouvrez-la, puis revenez ici.
          </p>
        )}
        {status === "unsupported" && <p className="text-sm text-navy/70">Ce navigateur ne prend pas en charge les notifications Web Push.</p>}
        {status === "unconfigured" && (
          <p className="text-sm text-navy/70">Les clés VAPID ne sont pas configurées sur le serveur : les notifications sont indisponibles (voir docs/admin-pwa/ADMIN_PWA_SETUP.md).</p>
        )}
        {status === "denied" && (
          <p className="flex gap-2.5 rounded-lg bg-red-50 px-3.5 py-3 text-sm text-red-800">
            <BellOff size={18} aria-hidden="true" className="mt-px shrink-0" />
            Les notifications sont bloquées pour ce site. Réautorisez-les dans les réglages du navigateur (icône à gauche de l&apos;adresse, ou réglages de l&apos;application installée), puis rechargez la page.
          </p>
        )}

        {(status === "off" || status === "on") && (
          <div className="flex flex-wrap items-center gap-2">
            {status === "off" ? (
              <Button variant="primary" onClick={enable} pending={busy === "enable"} pendingLabel="Activation…" disabled={!online}>
                <BellRing size={16} aria-hidden="true" />
                Activer sur cet appareil
              </Button>
            ) : (
              <>
                <Button variant="secondary" onClick={test} pending={busy === "test"} pendingLabel="Envoi…" disabled={!online}>
                  <Send size={16} aria-hidden="true" />
                  Envoyer un test
                </Button>
                <Button variant="dangerGhost" onClick={disable} pending={busy === "disable"} pendingLabel="Désactivation…" disabled={!online}>
                  <BellOff size={16} aria-hidden="true" />
                  Désactiver sur cet appareil
                </Button>
              </>
            )}
          </div>
        )}

        {(status === "off" || status === "on") && (
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-navy">Catégories reçues sur cet appareil</legend>
            <div className="space-y-2">
              {CATEGORIES.map((category) => (
                <Toggle
                  key={category.key}
                  id={`push-${category.key}`}
                  label={category.label}
                  description={category.description}
                  checked={categories.includes(category.key)}
                  onChange={(event) => toggleCategory(category.key, event.target.checked)}
                />
              ))}
            </div>
          </fieldset>
        )}

        <div className="rounded-lg bg-gray-50 px-4 py-3 text-xs leading-relaxed text-navy/70">
          <p className="font-medium text-navy/80">Confidentialité et limites</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-4">
            <li>Les notifications restent génériques (« Un nouveau message est disponible. ») : aucun nom, contenu, adresse ni nom de dépôt n&apos;apparaît sur l&apos;écran verrouillé.</li>
            <li>Les ouvrir mène à l&apos;administration : la connexion est demandée si la session a expiré.</li>
            <li>La livraison n&apos;est pas garantie (économie d&apos;énergie, mode Ne pas déranger, navigateur fermé selon le système). Les événements proches sont regroupés.</li>
          </ul>
        </div>

        {devices.length > 0 && (
          <div>
            <p className="mb-2 text-sm font-medium text-navy">Appareils abonnés</p>
            <ul className="divide-y divide-gray-100 rounded-lg border border-gray-200">
              {devices.map((device) => {
                const mobile = /iPhone|iPad|Android/.test(device.label ?? "")
                const Icon = mobile ? Smartphone : Laptop
                return (
                  <li key={device.id} className="flex items-center gap-3 px-3 py-2.5">
                    <Icon size={18} aria-hidden="true" className="shrink-0 text-navy/50" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-navy">
                        {device.label ?? "Appareil"}
                        {device.id === currentId && <span className="ml-2 text-xs font-medium text-accent">Cet appareil</span>}
                      </p>
                      <p className="text-xs text-navy/55">
                        Abonné {formatRelative(device.createdAt)}
                        {device.lastSuccessAt && ` · dernier envoi ${formatRelative(device.lastSuccessAt)}`}
                        {device.failures > 0 && ` · ${device.failures} échec${device.failures > 1 ? "s" : ""}`}
                      </p>
                    </div>
                    <IconButton icon={Trash2} tone="danger" label={`Retirer ${device.label ?? "cet appareil"} des notifications`} onClick={() => revoke(device.id)} />
                  </li>
                )
              })}
            </ul>
          </div>
        )}
        {devices.length === 0 && status === "off" && (
          <p className="flex items-center gap-2 text-sm text-navy/60">
            <Bell size={16} aria-hidden="true" />
            Aucun appareil abonné pour l&apos;instant.
          </p>
        )}
      </div>
    </Card>
  )
}
