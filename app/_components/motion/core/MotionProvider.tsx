"use client"

import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from "react"
import { MOTION_STORAGE_KEY, DEFAULT_PROFILE } from "./motion.config.ts"
import { getProfile, isMotionAllowed, isMotionMode } from "./motion.utils.ts"
import { detectQuality, qualitySettings, readDeviceSignals, type QualitySettings } from "./motion.quality.ts"
import type { MotionMode, MotionProfile, MotionProfileName } from "./motion.types.ts"

const REDUCED_SETTINGS: QualitySettings = qualitySettings("reduced", getProfile("reduced"))

export interface MotionContextValue {
  profile: MotionProfile
  /** User choice (auto / full / reduced). */
  mode: MotionMode
  /** Whether animations may run right now (choice + OS setting + profile). */
  allowed: boolean
  setMode: (mode: MotionMode) => void
  /** Graphics tier and the effects it allows (V2). "reduced" until measured on the client. */
  quality: QualitySettings
}

export const MotionContext = createContext<MotionContextValue | null>(null)

const REDUCE_QUERY = "(prefers-reduced-motion: reduce)"

function readStoredMode(): MotionMode {
  try {
    const value = window.localStorage.getItem(MOTION_STORAGE_KEY)
    return isMotionMode(value) ? value : "auto"
  } catch {
    return "auto"
  }
}

/**
 * Central motion configuration. Renders a `display: contents` wrapper carrying
 * `data-motion-profile` (CSS scale factors) so server-rendered children stay
 * Server Components. Keeps <html data-motion / data-motion-active> in sync
 * with the user's choice and the OS setting, live (no reload needed).
 *
 * Put `motionBootScript()` at the top of <body> so these attributes exist
 * before first paint.
 */
export default function MotionProvider({
  profile = DEFAULT_PROFILE,
  children,
}: {
  profile?: MotionProfileName
  children: ReactNode
}) {
  const [mode, setModeState] = useState<MotionMode>("auto")
  const [systemReduced, setSystemReduced] = useState(false)
  // The boot script already set <html> correctly: do not overwrite it before
  // the stored choice and the OS setting have been read on the client.
  const [synced, setSynced] = useState(false)

  useEffect(() => {
    const query = window.matchMedia(REDUCE_QUERY)
    const sync = () => {
      setSystemReduced(query.matches)
      setModeState(readStoredMode())
      setSynced(true)
    }
    sync()
    const onStorage = (event: StorageEvent) => {
      if (event.key === MOTION_STORAGE_KEY) sync()
    }
    query.addEventListener("change", sync)
    window.addEventListener("storage", onStorage)
    return () => {
      query.removeEventListener("change", sync)
      window.removeEventListener("storage", onStorage)
    }
  }, [])

  const allowed = isMotionAllowed(mode, systemReduced, profile)
  const [quality, setQuality] = useState<QualitySettings>(REDUCED_SETTINGS)

  useEffect(() => {
    if (!synced) return
    const root = document.documentElement
    root.setAttribute("data-motion", mode)
    root.toggleAttribute("data-motion-active", allowed)
    // Graphics tier from observed capabilities (never stored, never sent).
    const measure = () => {
      const signals = { ...readDeviceSignals(), motionAllowed: allowed }
      const resolved = getProfile(profile)
      const next = qualitySettings(detectQuality(signals, resolved), resolved, signals)
      setQuality((current) => (JSON.stringify(current) === JSON.stringify(next) ? current : next))
      if (next.quality === "reduced") root.removeAttribute("data-motion-quality")
      else root.setAttribute("data-motion-quality", next.quality)
      root.toggleAttribute("data-pin", next.pin)
    }
    measure()
    let timer = 0
    const onResize = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(measure, 200)
    }
    window.addEventListener("resize", onResize)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener("resize", onResize)
    }
  }, [mode, allowed, synced, profile])

  const setMode = useCallback((next: MotionMode) => {
    try {
      if (next === "auto") window.localStorage.removeItem(MOTION_STORAGE_KEY)
      else window.localStorage.setItem(MOTION_STORAGE_KEY, next)
    } catch {
      // Storage blocked: the choice still applies to this page view.
    }
    setModeState(next)
  }, [])

  const value = useMemo(
    () => ({ profile: getProfile(profile), mode, allowed, setMode, quality }),
    [profile, mode, allowed, setMode, quality],
  )

  return (
    <MotionContext.Provider value={value}>
      <div data-motion-profile={profile} style={{ display: "contents" }}>
        {children}
      </div>
    </MotionContext.Provider>
  )
}
