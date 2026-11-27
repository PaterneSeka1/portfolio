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
 */
export default function PageTransition({ children }) {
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
 */
export function SharedElement({ name, children, className = "" }) {
  if (!name) return children
  return (
    <div className={className} style={{ viewTransitionName: name, viewTransitionClass: "pm-morph" }}>
      {children}
    </div>
  )
}
