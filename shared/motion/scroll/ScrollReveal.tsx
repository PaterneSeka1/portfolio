import type { CSSProperties, ElementType, ReactNode } from "react"
import { resolveReveal, type RevealPresetName } from "../core/motion.presets.ts"
import { revealProps } from "../core/motion.utils.ts"
import type { RevealOptions } from "../core/motion.types.ts"

/**
 * Reveals its content once it enters the viewport (MotionObserver + CSS).
 * Server Component: renders a single element with data attributes, no JS of its own.
 *
 * <ScrollReveal variant="fade-up" intensity="strong" index={2}>…</ScrollReveal>
 * <ScrollReveal preset="image">…</ScrollReveal>
 *
 * Variants: fade, fade-up (default), fade-down, fade-left, fade-right, scale,
 * blur, mask, clip, image. Durations / delays / stagger in ms.
 * Never put a hover `translate` on the same element: wrap it instead
 * (reveals use translate/scale/clip-path; hovers should use transform).
 */
export default function ScrollReveal({
  as: Tag = "div",
  preset,
  children,
  className = "",
  style,
  ...options
}: RevealOptions & {
  as?: ElementType
  preset?: RevealPresetName
  children?: ReactNode
  className?: string
  style?: CSSProperties
  [key: string]: unknown
}) {
  const { variant, intensity, duration, delay, index, stagger, easing, repeat, ...rest } = options
  const props = revealProps(resolveReveal(preset, { variant, intensity, duration, delay, index, stagger, easing, repeat }))
  return (
    <Tag {...rest} {...props} className={className} style={{ ...props.style, ...style }}>
      {children}
    </Tag>
  )
}
