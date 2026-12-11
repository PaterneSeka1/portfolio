"use client"

import { useId } from "react"
import { useMotionProfile } from "../hooks/useMotion.ts"
import type { MotionMode } from "./motion.types.ts"

/**
 * Discreet motion preference control (radio group): Auto (follow the system),
 * Full, Reduced. Stored locally (localStorage), applied live, no account.
 * Labels come from the host app (translations): the kit holds no text.
 */
export default function MotionPreferences({
  labels,
  className = "",
}: {
  labels: { legend: string; auto: string; full: string; reduced: string }
  className?: string
}) {
  const { mode, setMode } = useMotionProfile()
  const name = useId()
  const options: MotionMode[] = ["auto", "full", "reduced"]
  return (
    <fieldset className={`pm-prefs ${className}`}>
      <legend className="pm-prefs-legend">{labels.legend}</legend>
      <div className="pm-prefs-options">
        {options.map((option) => (
          <label key={option} className="pm-prefs-option" data-checked={mode === option ? "" : undefined}>
            <input
              type="radio"
              name={name}
              value={option}
              checked={mode === option}
              onChange={() => setMode(option)}
            />
            <span>{labels[option]}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
