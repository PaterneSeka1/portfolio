"use client"

import { useEffect, useRef, type ReactNode } from "react"

/**
 * Marks the table-of-contents link of the section being read:
 * aria-current="location" + data-active on links whose href is "#id".
 * Server-rendered links keep working as plain anchors without it.
 * The reading line sits at ~35 % of the viewport height.
 * Props: children (a nav / list of anchor links), className.
 */
export default function ScrollSpy({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = ref.current
    if (!root || !("IntersectionObserver" in window)) return
    const links = Array.from(root.querySelectorAll<HTMLAnchorElement>('a[href^="#"]'))
    const targets = links
      .map((link) => document.getElementById(decodeURIComponent(link.hash.slice(1))))
      .filter((target): target is HTMLElement => Boolean(target))
    if (!targets.length) return

    const visible = new Set<Element>()
    const update = () => {
      const current = targets.find((target) => visible.has(target)) ?? null
      for (const link of links) {
        const active = current !== null && link.hash === `#${current.id}`
        link.toggleAttribute("data-active", active)
        if (active) link.setAttribute("aria-current", "location")
        else link.removeAttribute("aria-current")
      }
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target)
          else visible.delete(entry.target)
        }
        update()
      },
      { rootMargin: "-30% 0px -60% 0px" },
    )
    targets.forEach((target) => observer.observe(target))
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  )
}
