"use client"

import { useEffect, useRef, type CSSProperties, type ElementType, type ReactNode } from "react"

/**
 * Scroll storytelling without scroll-jacking. Children are plain server
 * markup:
 * - steps: elements with data-story-step (in order),
 * - optional visual panels: children of an element with data-story-panel
 *   (same order as the steps; the server marks the first one data-active).
 * The step crossing the middle of the viewport becomes active (data-active);
 * the root exposes --story-index, --story-progress (0…1) and data-story-ready.
 * Every step stays readable and focusable: activation only changes emphasis.
 */
export default function StickyStory({
  as: Tag = "div",
  className = "",
  style,
  children,
  ...props
}: {
  as?: ElementType
  className?: string
  style?: CSSProperties
  children?: ReactNode
  [key: string]: unknown
}) {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const root = ref.current
    if (!root || !("IntersectionObserver" in window)) return
    const steps = Array.from(root.querySelectorAll<HTMLElement>("[data-story-step]"))
    const panels = Array.from(root.querySelectorAll<HTMLElement>("[data-story-panel] > *"))
    if (!steps.length) return

    const activate = (index: number) => {
      steps.forEach((step, i) => step.toggleAttribute("data-active", i === index))
      panels.forEach((panel, i) => panel.toggleAttribute("data-active", i === index))
      root.style.setProperty("--story-index", String(index))
      root.style.setProperty("--story-progress", String(steps.length > 1 ? index / (steps.length - 1) : 1))
      root.setAttribute("data-story-index", String(index))
    }

    activate(0)
    root.setAttribute("data-story-ready", "")
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) activate(steps.indexOf(entry.target as HTMLElement))
        }
      },
      { rootMargin: "-45% 0px -50% 0px" },
    )
    steps.forEach((step) => observer.observe(step))
    // Keyboard users reading the steps also drive the story.
    const onFocus = (event: FocusEvent) => {
      const step = (event.target as Element | null)?.closest?.("[data-story-step]")
      if (step) activate(steps.indexOf(step as HTMLElement))
    }
    root.addEventListener("focusin", onFocus)
    return () => {
      observer.disconnect()
      root.removeEventListener("focusin", onFocus)
      root.removeAttribute("data-story-ready")
    }
  }, [])

  return (
    <Tag ref={ref} data-story="" className={className} style={style} {...props}>
      {children}
    </Tag>
  )
}
