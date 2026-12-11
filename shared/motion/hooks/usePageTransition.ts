"use client"

import { useContext } from "react"
import { PageTransitionContext, type PageTransitionContextValue } from "../transitions/TransitionProvider.tsx"

const FALLBACK: PageTransitionContextValue = {
  phase: "idle",
  isTransitioning: false,
  navigate: (href) => window.location.assign(href),
}

/**
 * Route transition state and programmatic navigation (V3).
 * `navigate(href, { variant, direction, label, source })` plays the same
 * choreography as a link click. Outside a TransitionProvider: plain page load.
 */
export function usePageTransition(): PageTransitionContextValue {
  return useContext(PageTransitionContext) ?? FALLBACK
}
