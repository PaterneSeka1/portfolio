"use client"

import { useEffect, useRef } from "react"
import { onScrollFrame } from "../core/motion.loop.ts"
import { clamp } from "../core/motion.utils.ts"

/**
 * Reading progress bar at the top of the viewport. Uses a CSS scroll-driven
 * animation where supported, and the shared scroll frame elsewhere.
 * Decorative (aria-hidden): the scrollbar already conveys the position.
 */
export default function ScrollProgress({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const element = ref.current
    if (!element) return
    if (CSS.supports("animation-timeline: scroll()")) {
      element.setAttribute("data-native", "")
      return
    }
    return onScrollFrame(() => {
      const max = document.documentElement.scrollHeight - window.innerHeight
      const value = String(max > 0 ? clamp(window.scrollY / max) : 0)
      return () => element.style.setProperty("--progress", value)
    })
  }, [])

  return <div ref={ref} aria-hidden="true" className={`pm-scroll-progress ${className}`} />
}
