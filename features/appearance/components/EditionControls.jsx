"use client"

/**
 * Visitor controls of a seasonal edition. Never floating: they live in the
 * event banner (compact) and in the footer (full labels), so they never cover
 * a call to action or the content.
 */
import { useTransition } from "react"
import { useRouter } from "next/navigation"
import { setClassicRendering, setDecorHidden, useDecorHidden } from "./visitor-preferences.js"

/** The edition has ornaments the visitor can hide (pattern, badge, particles). */
export const hasOrnaments = (view) => view.theme !== "normal" && (view.engine !== "none" || Boolean(view.pattern) || view.badge !== "none")

/**
 * @param {{ view: { theme: string, engine: string, pattern: string | null, badge: string, label?: string,
 *   suspended?: { theme: string, label: string } | null },
 *   labels: { hide: string, show: string, classic: string, restore: string, group: string },
 *   placement?: "banner" | "footer" }} props
 */
export default function EditionControls({ view, labels, placement = "footer" }) {
  const router = useRouter()
  const hidden = useDecorHidden()
  const [pending, startTransition] = useTransition()
  const active = view.theme !== "normal"
  if (!active && !view.suspended) return null

  const classic = (on) => {
    setClassicRendering(on)
    startTransition(() => router.refresh())
  }
  const restoreLabel = labels.restore.replace("{edition}", view.suspended?.label ?? "")

  return (
    <div role="group" aria-label={labels.group} className={`edition-controls edition-controls--${placement}`} aria-busy={pending || undefined}>
      {active && hasOrnaments(view) && (
        <button type="button" className="edition-controls__btn" aria-pressed={hidden} onClick={() => setDecorHidden(!hidden)}>
          {hidden ? labels.show : labels.hide}
        </button>
      )}
      {active && (
        <button type="button" className="edition-controls__btn" disabled={pending} onClick={() => classic(true)}>
          {labels.classic}
        </button>
      )}
      {!active && view.suspended && (
        <button type="button" className="edition-controls__btn" disabled={pending} onClick={() => classic(false)}>
          {restoreLabel}
        </button>
      )}
    </div>
  )
}
