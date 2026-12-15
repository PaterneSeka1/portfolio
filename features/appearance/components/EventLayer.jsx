"use client"

/**
 * Public layer of the active event theme (lot 4).
 *
 * - The decision comes from the server (same object for SSR and hydration):
 *   palette, badge and pattern are already applied by attributes on <html>,
 *   so the first paint is right and nothing flashes.
 * - Only the engine of the active theme is loaded (dynamic import), after
 *   hydration, and never when motion is reduced (live preference).
 * - Decors can be hidden by the visitor and the whole edition set aside
 *   ("rendu classique"): controls in the banner and the footer, never
 *   floating over the content. The short banner can be dismissed on its own.
 * - The page refreshes itself at the next calendar transition and when it
 *   becomes visible again after it (server time reference).
 */
import dynamic from "next/dynamic"
import { useEffect, useState } from "react"
import { createPortal } from "react-dom"
import { usePathname, useRouter } from "next/navigation"
import { useMotionQuality, useReducedMotion } from "@/shared/motion/hooks/useMotion.ts"
import { usePageVisibility } from "@/shared/motion/hooks/usePageVisibility.ts"
import { BANNER_KEY } from "../domain/boot.js"
import EditionControls from "./EditionControls.jsx"
import { useDecorHidden } from "./visitor-preferences.js"

const ENGINES = {
  snow: dynamic(() => import("./engines/Snow.jsx"), { ssr: false }),
  confetti: dynamic(() => import("./engines/Confetti.jsx"), { ssr: false }),
  petals: dynamic(() => import("./engines/Petals.jsx"), { ssr: false }),
  sparkles: dynamic(() => import("./engines/Sparkles.jsx"), { ssr: false }),
}

const MAX_TIMER = 2 ** 31 - 1

function useTransitionRefresh(nextTransition, serverNow) {
  const router = useRouter()
  const visible = usePageVisibility()
  const [skew] = useState(() => (typeof serverNow === "number" ? serverNow - Date.now() : 0))

  useEffect(() => {
    if (!nextTransition) return
    const delay = nextTransition - (Date.now() + skew) + 1000
    if (delay <= 0) {
      router.refresh()
      return
    }
    if (delay > MAX_TIMER) return
    const timer = setTimeout(() => router.refresh(), delay)
    return () => clearTimeout(timer)
  }, [nextTransition, skew, router])

  useEffect(() => {
    if (visible && nextTransition && Date.now() + skew >= nextTransition) router.refresh()
  }, [visible, nextTransition, skew, router])
}

/**
 * @param {{ view: { theme: string, engine: string, continuous: boolean, message: string, density: number,
 *   illustration: string | null, eventSlug: string | null, nextTransition: number | null, serverNow: number },
 *   labels: { hide: string, show: string, dismiss: string, classic: string, restore: string, group: string } }} props
 */
export default function EventLayer({ view, labels, contained = false }) {
  const reduced = useReducedMotion()
  const { settings } = useMotionQuality()
  const [mounted, setMounted] = useState(false)
  const decorHidden = useDecorHidden()
  const hidden = !contained && decorHidden
  const [dismissed, setDismissed] = useState(false)
  // Seasonal editions: particles live in the ornament zone of the composition
  // (around the portrait, the year), never as an overlay over the text.
  const [anchor, setAnchor] = useState(null)
  const pathname = usePathname()
  const bannerId = `${view.theme}:${view.eventSlug ?? ""}:${view.message}`

  useTransitionRefresh(contained ? null : view.nextTransition, view.serverNow)

  useEffect(() => {
    // Local choices are read after hydration (the boot script already applied them visually).
    const root = document.documentElement
    const frame = requestAnimationFrame(() => {
      setDismissed(!contained && root.dataset.bannerDismissed === "1")
      setAnchor(view.edition ? (contained ? null : document.querySelector("[data-edition-ornaments]")) : null)
      setMounted(true)
    })
    return () => cancelAnimationFrame(frame)
  }, [contained, view.edition, pathname])

  if (view.theme === "normal") return null

  const Engine = ENGINES[view.engine]
  const particles = Math.max(0, Math.min(1, settings?.particles ?? 0.5))
  // An edition without its ornament zone on this page (/work, case studies) shows no particles.
  const placed = !view.edition || contained || Boolean(anchor?.isConnected)
  const showEngine = Boolean(Engine) && mounted && !reduced && !hidden && particles > 0 && placed
  const engine = showEngine ? <Engine density={view.density * particles} contained={contained || Boolean(anchor)} session={!contained} /> : null

  const dismiss = () => {
    setDismissed(true)
    try {
      localStorage.setItem(BANNER_KEY, bannerId)
    } catch {}
    document.documentElement.dataset.bannerDismissed = "1"
  }

  return (
    <>
      <div className={contained ? "event-strip event-strip--contained" : "event-strip"} aria-hidden="true" />
      {view.message && !dismissed && (
        <div className={contained ? "event-banner event-banner--contained" : "event-banner"} role="note">
          {view.illustration && (
            // Decorative illustration from the media library; hidden if the file is missing.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={view.illustration} alt="" width={28} height={28} className="event-banner__img" onError={(event) => (event.currentTarget.style.display = "none")} />
          )}
          <span className="event-banner__text">{view.message}</span>
          {!contained && <EditionControls view={view} labels={labels} placement="banner" />}
          {!contained && (
            <button type="button" className="event-banner__close" onClick={dismiss} aria-label={labels.dismiss}>
              <span aria-hidden="true">×</span>
            </button>
          )}
        </div>
      )}
      {engine && (anchor ? createPortal(engine, anchor) : engine)}
    </>
  )
}
