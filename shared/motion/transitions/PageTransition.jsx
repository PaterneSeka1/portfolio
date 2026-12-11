"use client"

import * as React from "react"

// React's ViewTransition ships with the React canary bundled by Next.js 16 App
// Router. Absent elsewhere: the component then renders its children as is.
const ViewTransition = React.ViewTransition ?? React.unstable_ViewTransition ?? null

/**
 * Page transitions through the View Transitions API (progressive enhancement):
 * the router swaps the page immediately (no artificial delay, Link prefetch
 * kept), the browser animates old → new snapshots with the `pm-page` class
 * (styles/transitions.css). Unsupported browsers, reduced motion: instant swap.
 * Back / forward, anchors and scroll restoration stay native.
 *
 * V2 — `variant`: "fade" (V1: mask + depth) or "circle": the new page opens
 * as a circle from the point clicked (keyboard: from the focused link) while
 * the old one recedes. Sets <html data-page-transition> and --vt-x / --vt-y.
 */
export default function PageTransition({ children, variant = "fade" }) {
  React.useEffect(() => {
    const root = document.documentElement
    root.dataset.pageTransition = variant
    if (variant !== "circle") return
    const origin = (x, y) => {
      root.style.setProperty("--vt-x", `${Math.round(x)}px`)
      root.style.setProperty("--vt-y", `${Math.round(y)}px`)
    }
    const onPointer = (event) => origin(event.clientX, event.clientY)
    const onKey = (event) => {
      if (event.key !== "Enter") return
      const rect = event.target instanceof Element ? event.target.getBoundingClientRect() : null
      if (rect) origin(rect.left + rect.width / 2, rect.top + rect.height / 2)
    }
    window.addEventListener("pointerdown", onPointer, { passive: true, capture: true })
    window.addEventListener("keydown", onKey, { capture: true })
    return () => {
      window.removeEventListener("pointerdown", onPointer, { capture: true })
      window.removeEventListener("keydown", onKey, { capture: true })
      delete root.dataset.pageTransition
    }
  }, [variant])

  if (!ViewTransition) return children
  // Not keyed by route: a navigation is an "update" of this boundary, which
  // lets named shared elements inside the old and new pages pair up.
  return <ViewTransition default="pm-page">{children}</ViewTransition>
}

/**
 * Shared element between two pages (project thumbnail → case study visual).
 * Uses the native `view-transition-name` CSS property: during the page
 * transition the browser pairs elements carrying the same name on the old and
 * new page and morphs one into the other (class `pm-morph` for timing).
 * `name` must be unique on each page (a duplicate cancels the animation, never
 * the navigation). Without View Transitions support it is a plain wrapper.
 *
 * V3: also carries `data-shared={name}`, read by TransitionProvider's
 * cross-browser shared element transition (transitions/shared-element.ts),
 * which is the one used by the site's layout.
 */
export function SharedElement({ name, children, className = "" }) {
  if (!name) return children
  return (
    <div className={className} data-shared={name} style={{ viewTransitionName: name, viewTransitionClass: "pm-morph" }}>
      {children}
    </div>
  )
}
