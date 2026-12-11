import type { CSSProperties, ElementType, ReactNode } from "react"
import ScrollScene from "./ScrollScene.tsx"

/**
 * Vertical scroll parallax: the content drifts by `range` px (positive =
 * slower than the page) while crossing the viewport. Scaled by the profile's
 * --pm-parallax (0 in professional / minimal / reduced). Decorative layers only.
 */
export default function Parallax({
  range = 80,
  as,
  className = "",
  style,
  children,
}: {
  range?: number
  as?: ElementType
  className?: string
  style?: CSSProperties
  children?: ReactNode
}) {
  return (
    <ScrollScene as={as} className={`pm-parallax ${className}`} style={{ "--parallax-range": `${range}px`, ...style } as CSSProperties}>
      {children}
    </ScrollScene>
  )
}
