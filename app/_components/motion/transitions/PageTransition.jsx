"use client"

import * as React from "react"
import { usePathname } from "next/navigation"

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
  const pathname = usePathname()
  if (!ViewTransition) return children
  return (
    <ViewTransition key={pathname} default="pm-page">
      {children}
    </ViewTransition>
  )
}

/**
 * Shared element between two pages (project thumbnail → case study visual).
 * `name` must be unique on each page. Renders children unchanged where the
 * API is unavailable.
 */
export function SharedElement({ name, children }) {
  if (!ViewTransition || !name) return children
  return (
    <ViewTransition name={name} share="pm-morph" default="none">
      {children}
    </ViewTransition>
  )
}
