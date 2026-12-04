import Link from "next/link"
import type { ComponentProps } from "react"
import type { TransitionDirection, TransitionVariant } from "../core/motion.transitions.ts"

type LinkProps = ComponentProps<typeof Link>

/**
 * next/link with an explicit route transition (V3). Server-safe: it only
 * writes data attributes read by TransitionProvider, so plain <Link>s keep
 * working and get the transition chosen by the policy
 * (core/motion.transitions.ts → chooseTransition).
 *
 * - transition: force a variant, or "none" for the native behaviour
 * - direction: 1 forward / -1 back (previous project…)
 * - label: title shown on the covered screen
 */
export default function TransitionLink({
  transition,
  direction,
  label,
  ...props
}: LinkProps & { transition?: TransitionVariant | "none"; direction?: TransitionDirection; label?: string }) {
  return (
    <Link
      {...props}
      data-transition={transition}
      data-transition-direction={direction}
      data-transition-label={label}
    />
  )
}
