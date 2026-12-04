"use client"

/**
 * Orchestrated route transitions (V3) — Next.js App Router adapter.
 *
 * Stays mounted in the layout. For every eligible internal link click it runs:
 *   1. exit      the old page's animations pause, the overlay COVERS it
 *   2. navigate  router.push() only once the screen is covered
 *   3. prepare   waits for the real destination (pathname committed, streamed
 *                `loading.jsx` skeleton replaced, fonts / pinned scenes measured),
 *                scroll reset under the overlay
 *   4. reveal    the overlay lifts; reveals and CSS entrances of the new page
 *                play only now (MotionObserver + transitions.css)
 *   5. settle    focus and pending clicks
 *
 * Plans and policy: core/motion.transitions.ts (pure, unit-tested).
 * Never in the way of native behaviour: modified clicks (new tab), external
 * links, downloads, `target`, same-page anchors, /admin and /api, reduced
 * motion, `data-transition="none"` all keep the browser / Next.js default.
 * Back / forward stay native (scroll restoration included); the new page is
 * then uncovered with the reverse movement. No user can stay stuck: every
 * wait is capped, a watchdog clears the overlay, a route that never commits
 * falls back to a full page load.
 */
import {
  createContext,
  startTransition,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react"
import { usePathname, useRouter } from "next/navigation"
import {
  chooseTransition,
  routeTimings,
  scaleTimings,
  transitionPlan,
  type TransitionDirection,
  type TransitionVariant,
} from "../core/motion.transitions.ts"
import { getProfile } from "../core/motion.utils.ts"
import { createFlight, findShared, sharedSourceOf, type SharedFlight } from "./shared-element.ts"
import { getSmoothScroll } from "../engines/smooth-scroll.tsx"
import { getLoadedGsap } from "../engines/gsap-adapter.ts"

export type TransitionPhase = "idle" | "cover" | "navigating" | "reveal"

export interface NavigateOptions {
  variant?: TransitionVariant | "none"
  direction?: TransitionDirection
  /** Title shown on the covered screen (curtain, mask). */
  label?: string
  /** Element whose `data-shared` visual flies to the new page. */
  source?: Element | null
  /** Origin of the circle variant (viewport px). */
  origin?: { x: number; y: number }
}

export interface PageTransitionContextValue {
  phase: TransitionPhase
  isTransitioning: boolean
  /** Programmatic navigation with the same choreography as a link click. */
  navigate: (href: string, options?: NavigateOptions) => void
}

export const PageTransitionContext = createContext<PageTransitionContextValue | null>(null)

const PANELS = 5
const SKIP_PREFIXES = ["/admin", "/api", "/_next", "/og"]
const FILE_PATTERN = /\.[a-z0-9]{2,5}$/i

const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms))
const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))

/** Resolves when every animation has finished (or after its budget: never hangs). */
const finished = (animations: Animation[], budget: number) =>
  Promise.race([
    Promise.all(animations.map((animation) => animation.finished.catch(() => undefined))).then(() => undefined),
    wait(budget + 200),
  ])

const motionActive = () => document.documentElement.hasAttribute("data-motion-active")

/** Internal URL this provider may animate, or null to keep the native behaviour. */
export function eligibleUrl(anchor: HTMLAnchorElement, event?: MouseEvent): URL | null {
  if (event && (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)) return null
  if (anchor.target && anchor.target !== "_self") return null
  if (anchor.hasAttribute("download") || anchor.dataset.transition === "none") return null
  const href = anchor.getAttribute("href")
  if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) return null
  let url: URL
  try {
    url = new URL(anchor.href, window.location.href)
  } catch {
    return null
  }
  if (url.origin !== window.location.origin) return null
  if (SKIP_PREFIXES.some((prefix) => url.pathname === prefix || url.pathname.startsWith(`${prefix}/`))) return null
  if (FILE_PATTERN.test(url.pathname)) return null
  // Same document (anchor, query change): native / Next.js behaviour.
  if (url.pathname === window.location.pathname) return null
  return url
}

const LOCALES = ["en"]
function routeInfo(pathname: string) {
  const [, first = "", ...rest] = pathname.split("/")
  if (LOCALES.includes(first)) return { locale: first, path: `/${rest.join("/")}`.replace(/\/$/, "") || "/" }
  return { locale: "fr", path: pathname.replace(/\/$/, "") || "/" }
}

/** Destination title: explicit label, then the section label, then the link text. */
function labelFor(anchor: HTMLAnchorElement | null, path: string, labels: Record<string, string>) {
  const explicit = anchor?.dataset.transitionLabel
  if (explicit) return explicit
  const section = path === "/" ? "/" : `/${path.split("/")[1]}`
  const known = labels[section]
  if (known && !/^\/work\/./.test(path)) return known
  const text = (anchor?.getAttribute("aria-label") || anchor?.textContent || "").replace(/\s+/g, " ").trim()
  return text.length > 2 && text.length <= 48 ? text : known ?? ""
}

export default function TransitionProvider({
  children,
  labels = {},
  mark,
}: {
  children: ReactNode
  /** Section titles by path ("/", "/work"…) shown on the covered screen. */
  labels?: Record<string, string>
  /** Brand mark (monogram) of the logo variant. */
  mark?: ReactNode
}) {
  const router = useRouter()
  const pathname = usePathname() ?? "/"
  const [phase, setPhase] = useState<TransitionPhase>("idle")

  const overlayRef = useRef<HTMLDivElement>(null)
  const labelRef = useRef<HTMLParagraphElement>(null)
  const markRef = useRef<HTMLDivElement>(null)
  const flightLayerRef = useRef<HTMLDivElement>(null)

  const busy = useRef(false)
  const pending = useRef<{ href: string; options: NavigateOptions } | null>(null)
  const pathRef = useRef(pathname)
  const routeWaiters = useRef(new Set<(path: string) => void>())
  const historyNavigation = useRef(false)
  const labelsRef = useRef(labels)
  useEffect(() => {
    labelsRef.current = labels
  })

  const setRootPhase = useCallback((next: TransitionPhase, variant?: string) => {
    const root = document.documentElement
    if (next === "idle") {
      delete root.dataset.transitionPhase
      delete root.dataset.transitionVariant
    } else {
      root.dataset.transitionPhase = next
      if (variant) root.dataset.transitionVariant = variant
    }
    setPhase(next)
  }, [])

  const panelsOf = useCallback(
    () => Array.from(overlayRef.current?.querySelectorAll<HTMLElement>(".pm-route-panel") ?? []),
    [],
  )

  const resetOverlay = useCallback(() => {
    const overlay = overlayRef.current
    if (!overlay) return
    overlay.getAnimations({ subtree: true }).forEach((animation) => animation.cancel())
    overlay.removeAttribute("data-variant")
    panelsOf().forEach((panel) => panel.removeAttribute("data-active"))
  }, [panelsOf])

  /** Back / forward entrance: overlay shown instantly, lifted downwards. */
  const playHistoryEntrance = useCallback(async () => {
    const overlay = overlayRef.current
    if (!overlay) return
    busy.current = true
    const plan = transitionPlan("reverse", { direction: -1, x: 0, y: 0, width: innerWidth, height: innerHeight })
    const factor = getProfile(document.querySelector("[data-motion-profile]")?.getAttribute("data-motion-profile")).duration || 1
    const duration = Math.round(routeTimings.quick * factor * 1.2)
    overlay.dataset.variant = "reverse"
    const [panel] = panelsOf()
    panel?.setAttribute("data-active", "")
    setRootPhase("reveal", "reverse")
    const animations = panel ? [panel.animate(plan.reveal(0), { duration, easing: plan.easing, fill: "both" })] : []
    await finished(animations, duration)
    resetOverlay()
    setRootPhase("idle")
    busy.current = false
    window.dispatchEvent(new CustomEvent("pm:route-reveal"))
  }, [panelsOf, resetOverlay, setRootPhase])

  // Route committed: resolve the waiters (any new pathname counts: redirects
  // such as /projets → /work land on another path than the one requested).
  useLayoutEffect(() => {
    if (pathRef.current === pathname) return
    pathRef.current = pathname
    routeWaiters.current.forEach((resolve) => resolve(pathname))
    routeWaiters.current.clear()
    // Back / forward: the page is already swapped, uncover it with the reverse
    // movement (before paint: no flash of the new page).
    if (historyNavigation.current && !busy.current) {
      historyNavigation.current = false
      if (motionActive()) void playHistoryEntrance()
    }
    historyNavigation.current = false
  }, [pathname, playHistoryEntrance])

  const waitForRoute = useCallback((from: string) => {
    if (pathRef.current !== from) return Promise.resolve(true)
    return Promise.race([
      new Promise<boolean>((resolve) => routeWaiters.current.add(() => resolve(true))),
      wait(routeTimings.navigationTimeout).then(() => false),
    ])
  }, [])

  /** Destination ready: streamed skeleton replaced (capped), two frames painted. */
  const waitForContent = useCallback(async () => {
    const start = performance.now()
    while (performance.now() - start < routeTimings.contentTimeout) {
      if (!document.querySelector('#main [aria-busy="true"]')) break
      await wait(50)
    }
    await nextFrame()
    await nextFrame()
  }, [])

  const run = useCallback(
    async (href: string, options: NavigateOptions, anchor: HTMLAnchorElement | null, keyboard: boolean) => {
      const overlay = overlayRef.current
      const url = new URL(href, window.location.href)
      if (!overlay || !motionActive()) {
        router.push(url.pathname + url.search + url.hash)
        return
      }
      busy.current = true
      const fromPath = window.location.pathname
      const from = routeInfo(fromPath)
      const to = routeInfo(url.pathname)
      // Shared visual: inside the link, or named by data-transition-source
      // (a "back to the list" link carries its page's hero visual).
      const named = anchor?.dataset.transitionSource
      const source = options.source ?? (anchor ? sharedSourceOf(anchor) ?? (named ? findShared(named) : null) : null)
      const quality = (document.documentElement.getAttribute("data-motion-quality") ?? "balanced") as "high" | "balanced" | "lightweight"
      const decision = options.variant
        ? { variant: options.variant, direction: options.direction ?? 1 }
        : chooseTransition({
            from,
            to,
            requested: anchor?.dataset.transition,
            requestedDirection: Number(anchor?.dataset.transitionDirection) === -1 ? -1 : options.direction ?? null,
            hasSharedSource: Boolean(source),
            quality,
          })

      if (decision.variant === "none") {
        busy.current = false
        startTransition(() => router.push(url.pathname + url.search + url.hash))
        return
      }

      const rect = anchor?.getBoundingClientRect() ?? null
      const origin = options.origin ?? (rect ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 } : { x: innerWidth / 2, y: innerHeight / 2 })
      const plan = transitionPlan(decision.variant, {
        direction: decision.direction,
        x: origin.x,
        y: origin.y,
        width: innerWidth,
        height: innerHeight,
        rect: rect && { top: rect.top, left: rect.left, width: rect.width, height: rect.height },
      })
      const profile = getProfile(document.querySelector("[data-motion-profile]")?.getAttribute("data-motion-profile"))
      const timings = scaleTimings(plan, profile.duration || 1)
      const panels = panelsOf().slice(0, plan.panels)

      let flight: SharedFlight | null = null
      // Watchdog: whatever happens below, the overlay is gone after this.
      const watchdog = window.setTimeout(() => {
        flight?.dispose()
        resetOverlay()
        setRootPhase("idle")
        busy.current = false
      }, routeTimings.navigationTimeout + routeTimings.contentTimeout + routeTimings.budget + 1000)

      try {
        // 1. Exit + cover.
        overlay.dataset.variant = decision.variant
        overlay.dataset.direction = String(decision.direction)
        panels.forEach((panel) => panel.setAttribute("data-active", ""))
        const label = plan.label ? options.label ?? labelFor(anchor, to.path, labelsRef.current) : ""
        if (labelRef.current) labelRef.current.textContent = label
        setRootPhase("cover", decision.variant)
        router.prefetch(url.pathname + url.search)
        if (decision.variant === "shared" && source && flightLayerRef.current) flight = createFlight(source as HTMLElement, flightLayerRef.current)

        const coverAnimations = panels.map((panel, index) =>
          panel.animate(plan.cover(index), { duration: timings.cover, delay: timings.delay(index), easing: plan.easing, fill: "both" }),
        )
        const extras: Animation[] = []
        if (label && labelRef.current) {
          extras.push(labelRef.current.animate([{ transform: "translateY(110%)" }, { transform: "translateY(0%)" }], { duration: timings.cover * 0.8, delay: timings.cover * 0.45, easing: "cubic-bezier(0.22, 0.8, 0.2, 1)", fill: "both" }))
        }
        if (plan.logo && markRef.current) {
          extras.push(markRef.current.animate([{ opacity: 0, transform: "scale(0.82)" }, { opacity: 1, transform: "scale(1)" }], { duration: timings.cover * 0.7, delay: timings.cover * 0.4, easing: "cubic-bezier(0.22, 0.8, 0.2, 1)", fill: "both" }))
        }
        const lastDelay = timings.delay(Math.max(0, panels.length - 1))
        await Promise.all([finished(coverAnimations, timings.cover + lastDelay), flight?.grow(timings.cover)])

        // 2. Navigate, only now that the old page is hidden.
        setRootPhase("navigating", decision.variant)
        const target = url.pathname + url.search + url.hash
        startTransition(() => router.push(target, { scroll: false }))
        const committed = await waitForRoute(fromPath)
        if (!committed) {
          // Router never committed (network error, server failure): full load.
          window.location.assign(url.href)
          return
        }

        // 3. Prepare the destination under the overlay.
        await Promise.all([waitForContent(), wait(timings.hold)])
        const lenis = getSmoothScroll()
        const hashTarget = url.hash ? document.getElementById(decodeURIComponent(url.hash.slice(1))) : null
        const top = hashTarget ? hashTarget.getBoundingClientRect().top + window.scrollY - 80 : 0
        lenis?.scrollTo(top, { immediate: true, force: true })
        window.scrollTo({ top, left: 0, behavior: "instant" as ScrollBehavior })
        getLoadedGsap()?.ScrollTrigger.refresh()
        await nextFrame()

        // 4. Reveal.
        setRootPhase("reveal", decision.variant)
        window.dispatchEvent(new CustomEvent("pm:route-reveal", { detail: { variant: decision.variant } }))
        extras.forEach((animation) => animation.cancel())
        const outs: Animation[] = []
        if (label && labelRef.current) {
          outs.push(labelRef.current.animate([{ transform: "translateY(0%)", opacity: 1 }, { transform: "translateY(-60%)", opacity: 0 }], { duration: timings.reveal * 0.5, easing: plan.easing, fill: "both" }))
        }
        if (plan.logo && markRef.current) {
          outs.push(markRef.current.animate([{ opacity: 1, transform: "scale(1)" }, { opacity: 0, transform: "scale(1.15)" }], { duration: timings.reveal * 0.45, easing: plan.easing, fill: "both" }))
        }
        coverAnimations.forEach((animation) => animation.cancel())
        const revealAnimations = panels.map((panel, index) =>
          panel.animate(plan.reveal(index), { duration: timings.reveal, delay: timings.delay(index), easing: plan.easing, fill: "both" }),
        )
        await Promise.all([finished([...revealAnimations, ...outs], timings.reveal + lastDelay), flight?.land(timings.reveal)])

        // 5. Settle: focus follows keyboard navigations (skip-link target).
        const active = document.activeElement
        if (keyboard || !active || active === document.body || !active.isConnected) {
          document.getElementById("main")?.focus({ preventScroll: true })
        }
      } finally {
        window.clearTimeout(watchdog)
        flight?.dispose()
        resetOverlay()
        setRootPhase("idle")
        busy.current = false
        const next = pending.current
        pending.current = null
        if (next && new URL(next.href, window.location.href).pathname !== window.location.pathname) {
          void run(next.href, next.options, null, false)
        }
      }
    },
    [panelsOf, resetOverlay, router, setRootPhase, waitForContent, waitForRoute],
  )

  const navigate = useCallback(
    (href: string, options: NavigateOptions = {}) => {
      if (busy.current) {
        // Fast clicks: the latest destination wins once the current one is shown.
        pending.current = { href, options }
        return
      }
      void run(href, options, null, false)
    },
    [run],
  )

  // Single capture listener for every internal link (next/link skips its own
  // navigation when the click is defaultPrevented).
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const anchor = (event.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null
      if (!anchor || !motionActive()) return
      const url = eligibleUrl(anchor, event)
      if (!url) return
      event.preventDefault()
      if (busy.current) {
        pending.current = { href: url.href, options: {} }
        return
      }
      // detail === 0: activated with the keyboard (Enter).
      void run(url.href, {}, anchor, event.detail === 0)
    }
    const onPopState = () => {
      historyNavigation.current = true
    }
    // Restored from the back/forward cache mid-transition: never stay covered.
    const onPageShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return
      resetOverlay()
      setRootPhase("idle")
      busy.current = false
    }
    window.addEventListener("click", onClick, { capture: true })
    window.addEventListener("popstate", onPopState)
    window.addEventListener("pageshow", onPageShow)
    return () => {
      window.removeEventListener("click", onClick, { capture: true })
      window.removeEventListener("popstate", onPopState)
      window.removeEventListener("pageshow", onPageShow)
    }
  }, [resetOverlay, run, setRootPhase])

  const value = useMemo(() => ({ phase, isTransitioning: phase !== "idle", navigate }), [phase, navigate])

  return (
    <PageTransitionContext.Provider value={value}>
      {children}
      <div ref={overlayRef} className="pm-route" aria-hidden="true">
        {Array.from({ length: PANELS }, (_, index) => (
          <i key={index} className="pm-route-panel" style={{ "--p": index } as CSSProperties} />
        ))}
        <div className="pm-route-centre">
          {mark ? (
            <div ref={markRef} className="pm-route-mark">
              {mark}
            </div>
          ) : null}
          <div className="pm-route-label-mask">
            <p ref={labelRef} className="pm-route-label" />
          </div>
        </div>
        <div ref={flightLayerRef} className="pm-route-flights" />
        <span className="pm-route-progress" />
      </div>
    </PageTransitionContext.Provider>
  )
}
