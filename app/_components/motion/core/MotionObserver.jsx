"use client"

import { useEffect } from "react"
import { usePathname } from "next/navigation"

const REVEAL = "[data-reveal], [data-reveal-children], [data-split][data-split-trigger='view']"
const AMBIENT = "[data-ambient]"
const DEFAULT_MARGIN = "0px 0px -8% 0px"

const isActive = () => document.documentElement.hasAttribute("data-motion-active")
/** A route transition covers the page (V3): reveals wait for the overlay to lift. */
const isCovered = () => {
  const phase = document.documentElement.dataset.transitionPhase
  return phase === "cover" || phase === "navigating"
}
const reveal = (element) => element.setAttribute("data-revealed", "")

/**
 * Whether React has hydrated this server-rendered element. Pages under a
 * Suspense boundary hydrate after the layout: writing attributes on them
 * earlier would be reported as a hydration mismatch. React marks hydrated
 * nodes with an internal "__reactFiber$…" key (checked, never read).
 */
const isHydrated = (element) => Object.keys(element).some((key) => key.startsWith("__reactFiber$"))

/**
 * Single client island behind every scroll reveal (Next.js adapter of the
 * Motion Kit: the only part that knows about the router).
 *
 * Markup stays server-rendered and only carries attributes:
 * - data-reveal="fade-up|mask|image|…" (+ data-reveal-repeat, data-reveal-threshold)
 * - data-reveal-children (stagger of direct children)
 * - data-split data-split-trigger="view" (text split by <SplitText>)
 * - data-ambient (loops paused while off-screen: toggles data-in-view)
 *
 * Hidden states exist from the first paint (CSS, under html[data-motion-active])
 * so nothing flashes at hydration; this observer then:
 * - adds html.motion-ready (disables the CSS failsafe),
 * - reveals immediately what is above the viewport (restored scroll, anchors),
 * - reveals the rest as it enters, once (or every time with data-reveal-repeat),
 * - picks up elements added later (client navigation, streaming, lazy blocks),
 * - sweeps after fast scrolls (End key, fling) so nothing is skipped,
 * - reveals everything as soon as motion gets disabled (OS setting or user choice),
 * - marks the intro as played after the first client navigation,
 * - V3: holds reveals while a route transition covers the page and plays
 *   them when the overlay lifts (`pm:route-reveal`), so entrances are seen.
 */
export default function MotionObserver() {
  const pathname = usePathname()

  // After a client navigation the intro is never replayed in this tab.
  useEffect(() => {
    const root = document.documentElement
    if (root.dataset.introSeen === "path" && root.dataset.introPath !== pathname) {
      root.setAttribute("data-intro", "short")
    }
    root.dataset.introSeen = "path"
    root.dataset.introPath ??= pathname
  }, [pathname])

  useEffect(() => {
    const root = document.documentElement
    root.classList.add("motion-ready")

    if (!("IntersectionObserver" in window)) {
      document.querySelectorAll(REVEAL).forEach(reveal)
      document.querySelectorAll(AMBIENT).forEach((element) => element.setAttribute("data-in-view", ""))
      return
    }

    const observers = new Map()
    const watched = new WeakSet()
    // Entered the viewport while the page was covered: revealed on route reveal.
    const held = new Map()

    const onEntries = (entries, observer) => {
      for (const entry of entries) {
        const element = entry.target
        const repeat = element.hasAttribute("data-reveal-repeat")
        if (entry.isIntersecting && isCovered()) {
          held.set(element, observer)
          continue
        }
        held.delete(element)
        if (entry.isIntersecting) {
          reveal(element)
          if (!repeat) {
            observer.unobserve(element)
            watched.delete(element)
          }
        } else if (repeat && entry.boundingClientRect.top > 0) {
          // Left through the bottom: replay next time it comes up.
          element.removeAttribute("data-revealed")
        }
      }
    }

    const observerFor = (threshold) => {
      if (!observers.has(threshold)) {
        observers.set(threshold, new IntersectionObserver(onEntries, { rootMargin: DEFAULT_MARGIN, threshold }))
      }
      return observers.get(threshold)
    }

    const ambientObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) entry.target.toggleAttribute("data-in-view", entry.isIntersecting)
      },
      { rootMargin: "120px 0px" },
    )

    // Elements seen before their hydration: retried every frame for up to ~3 s.
    let retryFrame = 0
    let retries = 0
    const retryLater = () => {
      if (retryFrame) return
      retryFrame = requestAnimationFrame(() => {
        retryFrame = 0
        retries += 1
        scan()
      })
    }

    const scan = (scope = document) => {
      const motion = isActive()
      const candidates = [
        ...(scope instanceof Element && scope.matches(REVEAL) ? [scope] : []),
        ...scope.querySelectorAll(REVEAL),
      ]
      let deferred = false
      for (const element of candidates) {
        if (watched.has(element) || (element.hasAttribute("data-revealed") && !element.hasAttribute("data-reveal-repeat"))) {
          continue
        }
        if (!isHydrated(element) && retries < 180) {
          deferred = true
          continue
        }
        // Static mode, or already scrolled past: show without waiting.
        if (!motion || element.getBoundingClientRect().bottom < 0) {
          reveal(element)
          if (!element.hasAttribute("data-reveal-repeat")) continue
        }
        const threshold = Number(element.getAttribute("data-reveal-threshold")) || 0.01
        observerFor(threshold).observe(element)
        watched.add(element)
      }
      const ambient = [
        ...(scope instanceof Element && scope.matches(AMBIENT) ? [scope] : []),
        ...scope.querySelectorAll(AMBIENT),
      ]
      ambient.forEach((element) => ambientObserver.observe(element))
      if (deferred) retryLater()
    }

    scan()

    // Elements added after the first scan (streamed sections, client-rendered lists).
    let pendingScan = 0
    const mutations = new MutationObserver((records) => {
      if (records.some((record) => record.addedNodes.length)) {
        cancelAnimationFrame(pendingScan)
        pendingScan = requestAnimationFrame(() => scan())
      }
    })
    mutations.observe(document.body, { childList: true, subtree: true })

    // Safety net for fast scrolls that jump over elements between two frames.
    let settleTimer = 0
    const sweep = () => {
      if (isCovered()) return
      const bottomEdge = window.innerHeight
      document.querySelectorAll("[data-reveal]:not([data-revealed]), [data-reveal-children]:not([data-revealed]), [data-split][data-split-trigger='view']:not([data-revealed])").forEach((element) => {
        if (element.getBoundingClientRect().top < bottomEdge && isHydrated(element)) reveal(element)
      })
    }
    const onScroll = () => {
      clearTimeout(settleTimer)
      settleTimer = window.setTimeout(sweep, 160)
    }
    window.addEventListener("scroll", onScroll, { passive: true })

    // Motion switched off mid-visit (OS setting or user choice): show everything.
    const attributes = new MutationObserver(() => {
      if (!isActive()) document.querySelectorAll(REVEAL).forEach(reveal)
    })
    attributes.observe(root, { attributes: true, attributeFilter: ["data-motion-active"] })

    // Route transition finished covering: play the held entrances now.
    const onRouteReveal = () => {
      held.forEach((observer, element) => {
        if (!element.isConnected) return
        reveal(element)
        if (!element.hasAttribute("data-reveal-repeat")) {
          observer.unobserve(element)
          watched.delete(element)
        }
      })
      held.clear()
      sweep()
    }
    window.addEventListener("pm:route-reveal", onRouteReveal)

    // Back/forward cache: a restored page may come back mid-scroll.
    const onPageShow = (event) => event.persisted && sweep()
    window.addEventListener("pageshow", onPageShow)

    return () => {
      observers.forEach((observer) => observer.disconnect())
      ambientObserver.disconnect()
      mutations.disconnect()
      attributes.disconnect()
      cancelAnimationFrame(pendingScan)
      cancelAnimationFrame(retryFrame)
      clearTimeout(settleTimer)
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("pageshow", onPageShow)
      window.removeEventListener("pm:route-reveal", onRouteReveal)
    }
  }, [pathname])

  return null
}
