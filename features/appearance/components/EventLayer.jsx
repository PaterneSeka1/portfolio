"use client"

/**
 * Public layer of the active event theme (lot 4).
 *
 * - The decision comes from the server (same object for SSR and hydration):
 *   palette, badge and pattern are already applied by attributes on <html>,
 *   so the first paint is right and nothing flashes.
 * - Only the engine of the active theme is loaded (dynamic import), after
 *   hydration, and never when motion is reduced (live preference).
 * - Continuous decors can be hidden by the visitor (stored locally); the
 *   short banner can be dismissed.
 * - The page refreshes itself at the next calendar transition and when it
 *   becomes visible again after it (server time reference).
 */
import dynamic from "next/dynamic"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useMotionQuality, useReducedMotion } from "../../../app/_components/motion/hooks/useMotion.ts"
import { usePageVisibility } from "../../../app/_components/motion/hooks/usePageVisibility.ts"
import { BANNER_KEY, DECOR_KEY } from "../domain/boot.js"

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
 *   labels: { hide: string, show: string, dismiss: string } }} props
 */
export default function EventLayer({ view, labels, contained = false }) {
  const reduced = useReducedMotion()
  const { settings } = useMotionQuality()
  const [mounted, setMounted] = useState(false)
  const [hidden, setHidden] = useState(false)
  const [dismissed, setDismissed] = useState(false)
  const bannerId = `${view.theme}:${view.eventSlug ?? ""}:${view.message}`

  useTransitionRefresh(contained ? null : view.nextTransition, view.serverNow)

  useEffect(() => {
    // Local choices are read after hydration (the boot script already applied them visually).
    const root = document.documentElement
    const frame = requestAnimationFrame(() => {
      setHidden(!contained && root.dataset.decorHidden === "1")
      setDismissed(!contained && root.dataset.bannerDismissed === "1")
      setMounted(true)
    })
    return () => cancelAnimationFrame(frame)
  }, [contained])

  if (view.theme === "normal") return null

  const Engine = ENGINES[view.engine]
  const particles = Math.max(0, Math.min(1, settings?.particles ?? 0.5))
  const showEngine = Boolean(Engine) && mounted && !reduced && !hidden && particles > 0

  const toggleDecor = () => {
    const next = !hidden
    setHidden(next)
    try {
      if (next) localStorage.setItem(DECOR_KEY, "1")
      else localStorage.removeItem(DECOR_KEY)
    } catch {}
    if (next) document.documentElement.dataset.decorHidden = "1"
    else delete document.documentElement.dataset.decorHidden
  }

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
          {!contained && (
            <button type="button" className="event-banner__close" onClick={dismiss} aria-label={labels.dismiss}>
              <span aria-hidden="true">×</span>
            </button>
          )}
        </div>
      )}
      {showEngine && <Engine density={view.density * particles} contained={contained} />}
      {!contained && view.continuous && !reduced && mounted && (
        <button type="button" className="event-decor-toggle" onClick={toggleDecor} aria-pressed={hidden} aria-label={hidden ? labels.show : labels.hide} title={hidden ? labels.show : labels.hide}>
          <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="event-decor-toggle__icon">
            <path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8" />
            {!hidden && <path d="M4 20 20 4" />}
          </svg>
          <span className="event-decor-toggle__label">{hidden ? labels.show : labels.hide}</span>
        </button>
      )}
    </>
  )
}
