import type { GraphicsQuality, MotionProfile } from "./motion.types.ts"

/**
 * Graphics quality tiers (V2). Pure functions: the inputs are measured in the
 * browser by `readDeviceSignals()`, nothing is stored or sent anywhere.
 */

export interface DeviceSignals {
  /** Animations allowed (user choice + OS setting). */
  motionAllowed: boolean
  /** navigator.hardwareConcurrency (logical cores), when exposed. */
  cores?: number
  /** navigator.deviceMemory (GB, Chromium only), when exposed. */
  memory?: number
  /** Data saver requested (navigator.connection.saveData). */
  saveData?: boolean
  /** WebGL context obtainable. */
  webgl?: boolean
  /** Viewport width in CSS px. */
  width?: number
  /** Precise hovering pointer (mouse, trackpad). */
  finePointer?: boolean
}

export interface QualitySettings {
  quality: GraphicsQuality
  /** WebGL effects may start. */
  webgl: boolean
  /** Max devicePixelRatio used for canvases. */
  dprMax: number
  /** Particle budget multiplier (1 = component default). */
  particles: number
  /** Pinned scroll scenes allowed (wide viewports only: no tall pinned scenes on phones). */
  pin: boolean
  /** Inertial smooth scroll allowed. */
  smoothScroll: boolean
}

/**
 * Picks a tier. Phones are NOT downgraded by default: a recent phone gets
 * "balanced" (same scenes, lighter canvases); only weak or data-saving
 * devices fall back to "lightweight".
 */
export function detectQuality(signals: DeviceSignals, profile: MotionProfile): GraphicsQuality {
  if (!signals.motionAllowed || profile.name === "reduced") return "reduced"
  if (signals.saveData) return "lightweight"
  const cores = signals.cores ?? 4
  const memory = signals.memory ?? 4
  if (cores <= 2 || memory <= 1) return "lightweight"
  if (!profile.capabilities.webgl) return "balanced"
  if (signals.webgl === false) return "balanced"
  const small = (signals.width ?? 1280) < 768
  if (small || cores < 6 || memory < 4) return "balanced"
  return "high"
}

export function qualitySettings(quality: GraphicsQuality, profile: MotionProfile, signals: Pick<DeviceSignals, "finePointer" | "width" | "webgl"> = {}): QualitySettings {
  const caps = profile.capabilities
  const wide = (signals.width ?? 1280) >= PIN_MIN_WIDTH
  // Audit M5: WebGL needs the profile capability AND the detected support.
  const webgl = caps.webgl && signals.webgl !== false
  switch (quality) {
    case "high":
      return { quality, webgl, dprMax: 2, particles: 1, pin: caps.pin && wide, smoothScroll: caps.smoothScroll && Boolean(signals.finePointer) }
    case "balanced":
      return { quality, webgl, dprMax: 1.25, particles: 0.5, pin: caps.pin && wide, smoothScroll: caps.smoothScroll && Boolean(signals.finePointer) }
    case "lightweight":
      return { quality, webgl: false, dprMax: 1, particles: 0.25, pin: false, smoothScroll: false }
    default:
      return { quality: "reduced", webgl: false, dprMax: 1, particles: 0, pin: false, smoothScroll: false }
  }
}

let webglSupport: boolean | undefined

/** Whether a WebGL context can be created (tested once, context released). */
export function hasWebGL() {
  if (webglSupport !== undefined) return webglSupport
  try {
    const canvas = document.createElement("canvas")
    const gl = canvas.getContext("webgl", { failIfMajorPerformanceCaveat: true })
    webglSupport = Boolean(gl)
    gl?.getExtension("WEBGL_lose_context")?.loseContext()
  } catch {
    webglSupport = false
  }
  return webglSupport
}

/** Reads the signals in the browser (no fingerprinting: coarse values only, never stored). */
export function readDeviceSignals(): DeviceSignals {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } }
  return {
    motionAllowed: document.documentElement.hasAttribute("data-motion-active"),
    cores: nav.hardwareConcurrency,
    memory: nav.deviceMemory,
    saveData: Boolean(nav.connection?.saveData),
    webgl: hasWebGL(),
    width: window.innerWidth,
    finePointer: window.matchMedia("(hover: hover) and (pointer: fine)").matches,
  }
}

/** Minimum viewport width (px) for pinned scenes. Mirrored in the boot script. */
export const PIN_MIN_WIDTH = 1024
