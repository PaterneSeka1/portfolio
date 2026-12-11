"use client"

import { useRef, type CSSProperties, type ElementType, type PointerEvent, type ReactNode } from "react"

/**
 * Light + border glow following the pointer inside a card (CSS variables
 * --spot-x / --spot-y / --spot-o, see styles/interactions.css). One handler
 * per card, rAF-batched, no React render. Decorative: no effect on touch.
 *
 * Props: as, className, size (px, default 420), color / borderColor (CSS colours), style.
 */
export default function SpotlightCard({
  children,
  as: Tag = "div",
  className = "",
  size,
  color,
  borderColor,
  style,
  ...props
}: {
  children: ReactNode
  as?: ElementType
  className?: string
  size?: number
  color?: string
  borderColor?: string
  style?: CSSProperties
  [key: string]: unknown
}) {
  const ref = useRef<HTMLElement>(null)
  const frame = useRef(0)

  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType !== "mouse") return
    const element = ref.current
    if (!element) return
    const { clientX, clientY } = event
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(() => {
      const rect = element.getBoundingClientRect()
      element.style.setProperty("--spot-x", `${clientX - rect.left}px`)
      element.style.setProperty("--spot-y", `${clientY - rect.top}px`)
      element.style.setProperty("--spot-o", "1")
    })
  }
  const onPointerLeave = () => {
    cancelAnimationFrame(frame.current)
    ref.current?.style.setProperty("--spot-o", "0")
  }

  const vars: Record<string, string> = {}
  if (size) vars["--spot-size"] = `${size}px`
  if (color) vars["--spot-color"] = color
  if (borderColor) vars["--spot-border"] = borderColor

  return (
    <Tag
      ref={ref}
      className={`pm-spotlight ${className}`}
      style={{ ...vars, ...style }}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      {...props}
    >
      {children}
    </Tag>
  )
}
