"use client"

import { useEffect } from "react"
import { usePathname } from "next/navigation"

/**
 * Page tonality following the section in view (V2, R2 tonal shifts).
 * Sections declare `data-tone="<name>"` (e.g. ink, deep, paper, accent).
 * The section crossing the middle of the viewport sets <html data-tone>;
 * CSS then transitions the page background and adapts the header contrast.
 * Without JS / before the first measure: no attribute, default tone.
 * The transition itself is CSS (removed by reduced motion: instant change).
 *
 * Next.js-aware (re-scans on route change): future @paterne/motion-next.
 */
export default function ToneShift({ fallback = "ink" }: { fallback?: string }) {
  const pathname = usePathname()

  useEffect(() => {
    const root = document.documentElement
    const sections = Array.from(document.querySelectorAll<HTMLElement>("[data-tone]"))
    if (!sections.length || !("IntersectionObserver" in window)) {
      root.removeAttribute("data-tone")
      return
    }
    const visible = new Map<Element, boolean>()
    const apply = () => {
      const current = sections.find((section) => visible.get(section))
      root.setAttribute("data-tone", current?.dataset.tone ?? fallback)
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) visible.set(entry.target, entry.isIntersecting)
        apply()
      },
      // A thin band in the middle of the viewport decides the tone.
      { rootMargin: "-49% 0px -49% 0px" },
    )
    sections.forEach((section) => observer.observe(section))
    return () => {
      observer.disconnect()
      root.removeAttribute("data-tone")
    }
  }, [pathname, fallback])

  return null
}
