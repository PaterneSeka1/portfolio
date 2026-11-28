"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft, ExternalLink, Loader2, Monitor, RotateCw, Smartphone, Tablet } from "lucide-react"
import { StatusBadge, buttonClass, cx } from "../../../../_ui/primitives"
import { usePwa } from "../../../../_pwa/store"

const DEVICES = [
  { key: "mobile", label: "Mobile", icon: Smartphone, width: 390 },
  { key: "tablet", label: "Tablette", icon: Tablet, width: 820 },
  { key: "desktop", label: "Ordinateur", icon: Monitor, width: null },
]

export default function PreviewFrame({ id, slug, title, status }) {
  const router = useRouter()
  const { installed } = usePwa()

  // Links to the admin inside the previewed page ("Retour à l'édition") open in the app,
  // not inside the frame (same origin, so the frame document is reachable).
  const onFrameLoad = (event) => {
    setLoading(false)
    try {
      const doc = event.currentTarget.contentDocument
      doc?.addEventListener("click", (clickEvent) => {
        const link = clickEvent.target instanceof Element ? clickEvent.target.closest("a[href]") : null
        if (!link) return
        const url = new URL(link.getAttribute("href"), window.location.origin)
        if (url.origin === window.location.origin && (url.pathname === "/admin" || url.pathname.startsWith("/admin/"))) {
          clickEvent.preventDefault()
          router.push(url.pathname + url.search + url.hash)
        }
      })
    } catch {
      /* cross-origin frame: nothing to do */
    }
  }
  const [device, setDevice] = useState("mobile")
  const [loading, setLoading] = useState(true)
  const [reloadKey, setReloadKey] = useState(0)
  const src = `/work/${encodeURIComponent(slug)}?preview=1`
  const width = DEVICES.find((d) => d.key === device)?.width

  return (
    <div className="-mx-4 -my-5 flex flex-col sm:-mx-6 sm:-my-8 lg:-mx-10 lg:-my-10" style={{ minHeight: "calc(100dvh - var(--admin-topbar-h) - var(--safe-top))" }}>
      <div className="flex flex-wrap items-center gap-2 border-b border-gray-200 bg-white px-3 py-2 sm:px-4">
        <Link href={`/admin/projets/${id}`} className={buttonClass({ variant: "ghost", size: "sm" })}>
          <ArrowLeft size={16} aria-hidden="true" />
          <span className="hidden sm:inline">Retour à l&apos;édition</span>
          <span className="sm:hidden">Édition</span>
        </Link>
        <p className="hidden min-w-0 flex-1 items-center gap-2 truncate text-sm font-medium text-navy md:flex">
          <span className="truncate">{title}</span>
          <StatusBadge status={status} />
        </p>
        <div role="group" aria-label="Taille de l'aperçu" className="ml-auto flex rounded-lg bg-gray-100 p-0.5 md:ml-0">
          {DEVICES.map((d) => {
            const Icon = d.icon
            return (
              <button
                key={d.key}
                type="button"
                aria-pressed={device === d.key}
                onClick={() => setDevice(d.key)}
                title={d.label}
                className={cx("admin-press inline-flex h-9 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium", device === d.key ? "bg-white text-navy shadow-sm" : "text-navy/60 hover:text-navy")}
              >
                <Icon size={15} aria-hidden="true" />
                <span className="hidden sm:inline">{d.label}</span>
                <span className="sr-only sm:hidden">{d.label}</span>
              </button>
            )
          })}
        </div>
        <button type="button" onClick={() => { setLoading(true); setReloadKey((k) => k + 1) }} aria-label="Recharger l'aperçu" title="Recharger l'aperçu" className={buttonClass({ variant: "ghost", size: "sm", className: "w-9 px-0" })}>
          <RotateCw size={15} aria-hidden="true" />
        </button>
        <a href={src} target="_blank" rel="noopener noreferrer" className={buttonClass({ variant: "secondary", size: "sm" })}>
          <ExternalLink size={15} aria-hidden="true" />
          <span className="hidden sm:inline">{installed ? "Ouvrir dans le navigateur" : "Nouvel onglet"}</span>
          <span className="sr-only sm:hidden">Ouvrir dans le navigateur</span>
        </a>
      </div>
      <div className="relative flex flex-1 justify-center bg-gray-200/70 p-0 sm:p-4">
        {loading && (
          <span role="status" className="absolute inset-0 flex items-center justify-center gap-2 text-sm text-navy/60">
            <Loader2 size={18} aria-hidden="true" className="animate-spin" />
            Chargement de l&apos;aperçu…
          </span>
        )}
        <iframe
          key={reloadKey}
          src={src}
          title={`Aperçu de ${title}`}
          onLoad={onFrameLoad}
          className="relative h-auto min-h-[70dvh] w-full flex-1 bg-white transition-[max-width] duration-(--pm-duration-component) ease-(--pm-ease-expo) sm:rounded-xl sm:shadow-lg"
          style={{ maxWidth: width ? `${width}px` : "100%" }}
        />
      </div>
    </div>
  )
}
