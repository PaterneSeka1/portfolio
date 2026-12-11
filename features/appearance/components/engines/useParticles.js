"use client"

import { useState } from "react"
import { usePageVisibility } from "../../../../app/_components/motion/hooks/usePageVisibility.ts"
import styles from "./engines.module.css"

/**
 * Particle list generated once on the client (engines are loaded without SSR).
 * Mobile screens get at most half the particles.
 */
export function useParticles(base, density, make) {
  const [items] = useState(() => {
    const narrow = window.matchMedia("(max-width: 767px)").matches
    const count = Math.max(0, Math.round(base * density * (narrow ? 0.5 : 1)))
    return Array.from({ length: Math.min(count, 60) }, (_, index) => make(index, Math.random))
  })
  return items
}

/** Container class: fixed overlay (site) or absolute (admin preview), paused when hidden. */
export function useLayerClass(contained) {
  const visible = usePageVisibility()
  return [styles.layer, contained && styles.contained, !visible && styles.paused].filter(Boolean).join(" ")
}

export { styles }
