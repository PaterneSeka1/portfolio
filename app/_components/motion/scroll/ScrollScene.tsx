"use client"

import { useEffect, useRef, type CSSProperties, type ElementType, type ReactNode } from "react"
import { onScrollFrame } from "../core/motion.loop.ts"
import { elementProgress } from "../core/motion.utils.ts"

/**
 * Writes the scroll progress of its element as --progress (0…1), once per
 * frame from a shared listener, for CSS to animate (parallax, pinned scenes,
 * scrubbed text). No scroll-jacking: the page scrolls natively.
 *
 * - mode "through" (default): 0 when the element enters at the bottom, 1 when it leaves at the top.
 * - mode "pin": progress of a tall wrapper whose child is position: sticky.
 * - mode "exit": 0 at rest at the top of the page, 1 once scrolled out (hero exit effects).
 * - rest: value used when motion is not allowed (static layout), default 0.5 for "through", 0 for "pin" / "exit".
 * - minWidth: px under which the scene stays at rest (e.g. no pinned scene on phones).
 */
export default function ScrollScene({
  as: Tag = "div",
  mode = "through",
  rest,
  minWidth = 0,
  className = "",
  style,
  children,
  ...props
}: {
  as?: ElementType
  mode?: "through" | "pin" | "exit"
  rest?: number
  minWidth?: number
  className?: string
  style?: CSSProperties
  children?: ReactNode
  [key: string]: unknown
}) {
  const ref = useRef<HTMLElement>(null)
  const restValue = rest ?? (mode === "through" ? 0.5 : 0)

  useEffect(() => {
    const element = ref.current
    if (!element) return
    let last = -1
    return onScrollFrame(() => {
      const active =
        document.documentElement.hasAttribute("data-motion-active") && window.innerWidth >= minWidth
      const rect = element.getBoundingClientRect()
      // Off-screen scenes keep their value: no style write, no paint.
      if (active && (rect.bottom < -200 || rect.top > window.innerHeight + 200) && last >= 0) return
      const value = active ? elementProgress(rect.top, rect.height, window.innerHeight, mode) : restValue
      if (Math.abs(value - last) < 0.0005) return
      last = value
      // Write phase: runs after every listener has read layout (motion.loop.ts).
      return () => {
        element.style.setProperty("--progress", value.toFixed(4))
        element.toggleAttribute("data-scene-active", active)
      }
    })
  }, [mode, restValue, minWidth])

  return (
    <Tag ref={ref} data-scene={mode} className={className} style={{ "--progress": restValue, ...style } as CSSProperties} {...props}>
      {children}
    </Tag>
  )
}
