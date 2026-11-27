"use client"

import { useContext, useEffect, useMemo, useState } from "react"
import { MotionContext } from "../../_components/motion/core/MotionProvider"
import { getProfile } from "../../_components/motion/core/motion.utils"
import { detectQuality, qualitySettings, readDeviceSignals } from "../../_components/motion/core/motion.quality"

/** Device signals read once on the client (coarse, never stored). */
export function useDeviceSignals() {
  const [signals, setSignals] = useState(null)
  useEffect(() => {
    // Read after mount: these APIs only exist in the browser.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSignals(readDeviceSignals())
  }, [])
  return signals
}

/** Quality settings the kit would pick for this profile / width on this device. */
export function scopeQuality(signals, profile, reduced, width, fallback) {
  const resolved = getProfile(reduced ? "reduced" : profile)
  if (!signals) return fallback
  const local = { ...signals, motionAllowed: !reduced && signals.motionAllowed !== false, ...(width ? { width } : {}) }
  return qualitySettings(detectQuality(local, resolved), resolved, local)
}

/**
 * Lab-only motion scope: overrides the kit's MotionContext for a preview
 * (profile, simulated viewport width, reduced motion) so JS components
 * (useReducedMotion, useMotionQuality) behave as they would under that
 * profile. CSS scale factors come from data-motion-profile on the wrapper.
 * The quality tier is computed with the kit's own detectQuality().
 */
export function LabScope({ profile, reduced = false, width, signals, children }) {
  const context = useContext(MotionContext)
  const value = useMemo(() => {
    const resolved = getProfile(reduced ? "reduced" : profile)
    const allowed = !reduced && (context?.allowed ?? true)
    const quality = scopeQuality(signals && { ...signals, motionAllowed: allowed }, profile, reduced, width, context?.quality)
    return { mode: context?.mode ?? "auto", setMode: context?.setMode ?? (() => {}), profile: resolved, allowed, quality }
  }, [context, profile, reduced, width, signals])
  return <MotionContext.Provider value={value}>{children}</MotionContext.Provider>
}

/**
 * Reduced-motion preview for the whole lab page: the kit's CSS keys every
 * hidden / moving state on <html data-motion-active> and data-motion, so the
 * preview removes / sets them while active and restores the previous values.
 * Must run in the event handler (before children mount) — see MotionLab.
 */
export function applyReducedPreview(on, saved) {
  const root = document.documentElement
  if (on) {
    saved.active = root.hasAttribute("data-motion-active")
    saved.mode = root.getAttribute("data-motion")
    root.removeAttribute("data-motion-active")
    root.setAttribute("data-motion", "reduced")
  } else if (saved.mode !== undefined) {
    root.toggleAttribute("data-motion-active", Boolean(saved.active))
    if (saved.mode) root.setAttribute("data-motion", saved.mode)
    else root.removeAttribute("data-motion")
    saved.mode = undefined
  }
}

/** Web Animations really running in an element (CSS animations, transitions, WAAPI). */
export function measureAnimations(element) {
  if (!element?.getAnimations) return null
  const list = element.getAnimations({ subtree: true })
  let end = 0
  let loops = 0
  for (const animation of list) {
    const timing = animation.effect?.getComputedTiming?.()
    const value = Number(timing?.endTime)
    if (!Number.isFinite(value)) loops++
    else end = Math.max(end, value)
  }
  return { count: list.length, end: Math.round(end), loops }
}
