import type { ReactNode } from "react"

/**
 * Label that rolls up to a copy of itself on hover / keyboard focus of the
 * closest link or button (R2). Pure CSS; the copy is generated content with an
 * empty alternative text, so assistive technologies read the label once.
 * Use inside <a>, <button> or an element with class "pm-roll-host".
 */
export default function RollingText({ children, className = "" }: { children: string; className?: string }): ReactNode {
  return (
    <span className={`pm-roll ${className}`}>
      <span className="pm-roll-inner" data-text={children}>
        {children}
      </span>
    </span>
  )
}
