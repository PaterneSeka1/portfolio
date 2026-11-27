import { DEFAULT_PROFILE, INTRO_STORAGE_KEY, MOTION_STORAGE_KEY, motionProfiles } from "./motion.config.ts"
import { distances, durations, staggers } from "./motion.tokens.ts"
import type { MotionMode, MotionProfile, MotionProfileName, RevealIntensity, RevealOptions } from "./motion.types.ts"

/* ---------------------------------------------------------------- numbers */

export const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value))

export const lerp = (from: number, to: number, factor: number) => from + (to - from) * factor

/** Maps `value` from [inMin, inMax] to [outMin, outMax], clamped. */
export function mapRange(value: number, inMin: number, inMax: number, outMin = 0, outMax = 1) {
  if (inMax === inMin) return outMin
  return outMin + clamp((value - inMin) / (inMax - inMin)) * (outMax - outMin)
}

/**
 * Scroll progress (0…1) of an element crossing the viewport.
 * `top` is its top relative to the viewport, `height` its height.
 * mode "through": 0 when its top reaches the viewport bottom, 1 when its bottom leaves the top.
 * mode "pin": 0 when its top reaches the viewport top, 1 when its bottom reaches the viewport bottom
 *            (progress of a sticky scene taller than the viewport).
 * mode "exit": 0 while its top is at (or below) the viewport top, 1 once it has fully left upwards.
 */
export function elementProgress(
  top: number,
  height: number,
  viewport: number,
  mode: "through" | "pin" | "exit" = "through",
) {
  if (mode === "exit") return height > 0 ? clamp(-top / height) : 0
  if (mode === "pin") {
    const distance = height - viewport
    return distance <= 0 ? (top <= 0 ? 1 : 0) : clamp(-top / distance)
  }
  return clamp((viewport - top) / (viewport + height))
}

/** Magnetic pull towards the pointer, zero outside `radius`, eased towards the edge. */
export function magneticOffset(dx: number, dy: number, radius: number, strength: number) {
  const distance = Math.hypot(dx, dy)
  if (distance >= radius || radius <= 0) return { x: 0, y: 0 }
  const falloff = 1 - distance / radius
  return { x: dx * strength * falloff, y: dy * strength * falloff }
}

export function toRoman(value: number) {
  if (!Number.isInteger(value) || value <= 0 || value >= 4000) return String(value)
  const table: [number, string][] = [
    [1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"],
    [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"],
  ]
  let rest = value
  let out = ""
  for (const [amount, letters] of table) {
    while (rest >= amount) {
      out += letters
      rest -= amount
    }
  }
  return out
}

/* --------------------------------------------------------------- profiles */

export function isProfileName(value: unknown): value is MotionProfileName {
  return typeof value === "string" && value in motionProfiles
}

export function getProfile(name?: string | null): MotionProfile {
  return isProfileName(name) ? motionProfiles[name] : motionProfiles[DEFAULT_PROFILE]
}

export function isMotionMode(value: unknown): value is MotionMode {
  return value === "auto" || value === "full" || value === "reduced"
}

/**
 * Whether animations may run. "auto" follows the OS preference; "full" is an
 * explicit, user-made choice that may override it; "reduced" always wins.
 * The "reduced" profile never animates.
 */
export function isMotionAllowed(mode: MotionMode, systemPrefersReduced: boolean, profile: MotionProfileName = DEFAULT_PROFILE) {
  if (profile === "reduced" || mode === "reduced") return false
  if (mode === "full") return true
  return !systemPrefersReduced
}

/** CSS custom properties applying a profile (consumed by styles/motion.css). */
export function profileCssVars(profile: MotionProfile): Record<string, string> {
  return {
    "--pm-scale-duration": String(profile.duration),
    "--pm-scale-distance": String(profile.distance),
    "--pm-scale-stagger": String(profile.stagger),
    "--pm-parallax": String(profile.parallax),
    "--pm-pointer": String(profile.pointer),
  }
}

/* ----------------------------------------------------------------- reveal */

const INTENSITY: Record<RevealIntensity, number> = { subtle: 0.5, normal: 1, strong: 1.8 }

/**
 * Attributes of a scroll-revealed element (consumed by MotionObserver and
 * styles/motion.css). Server-safe: returns plain props.
 */
export function revealProps({ variant = "fade-up", intensity = "normal", duration, delay, index, stagger, easing, repeat }: RevealOptions = {}) {
  const style: Record<string, string | number> = {}
  if (index !== undefined) style["--i"] = index
  if (duration !== undefined) style["--reveal-duration"] = `${duration}ms`
  if (delay !== undefined) style["--reveal-delay-base"] = `${delay}ms`
  if (stagger !== undefined) style["--reveal-stagger"] = `${stagger}ms`
  if (easing) style["--reveal-ease"] = `var(--pm-ease-${easing})`
  if (intensity !== "normal") style["--reveal-intensity"] = INTENSITY[intensity]
  return {
    "data-reveal": variant,
    ...(repeat ? { "data-reveal-repeat": "" } : {}),
    style,
  }
}

/** Default reveal timings exposed for documentation / the playground. */
export const revealDefaults = {
  duration: durations.section,
  stagger: staggers.items,
  distance: distances.md,
}

/* ------------------------------------------------------------------- text */

export interface TextToken {
  type: "word" | "space"
  value: string
  /** Index among words (spaces excluded). */
  index: number
  /** Characters of a word, for per-letter animations. */
  chars: string[]
}

/**
 * Splits text into words and spaces. Only breaking whitespace splits:
 * non-breaking spaces (French typography: « mot », 10 h, réel :) stay inside
 * their word so punctuation never wraps alone. Characters are split with
 * Intl.Segmenter when available so accents and emoji stay whole.
 */
export function splitText(text: string): TextToken[] {
  const tokens: TextToken[] = []
  let wordIndex = 0
  for (const part of String(text ?? "").split(/([ \t\n\r]+)/)) {
    if (!part) continue
    if (/^[ \t\n\r]+$/.test(part)) {
      tokens.push({ type: "space", value: " ", index: -1, chars: [] })
    } else {
      tokens.push({ type: "word", value: part, index: wordIndex++, chars: splitGraphemes(part) })
    }
  }
  return tokens
}

export function splitGraphemes(value: string): string[] {
  const Segmenter = (Intl as unknown as { Segmenter?: typeof Intl.Segmenter }).Segmenter
  if (Segmenter) {
    return Array.from(new Segmenter(undefined, { granularity: "grapheme" }).segment(value), (s) => s.segment)
  }
  return Array.from(value)
}

/* ------------------------------------------------------------ boot script */

/**
 * Inline script run before first paint (put it at the top of <body>).
 * Sets on <html>:
 * - data-motion = auto | full | reduced (stored user choice)
 * - data-motion-active when animations may run (choice + OS setting)
 * - data-intro when the intro sequence should play (first visit of the tab)
 * - data-motion-quality = high | balanced | lightweight (coarse first guess,
 *   refined by MotionProvider; see motion.quality.ts)
 * - data-pin when pinned scenes may use their pinned layout from first paint
 *   (`pin` option, wide viewport, tier above lightweight): no layout shift.
 * Without JavaScript none of these exist and every element stays visible.
 */
export function motionBootScript({ intro = true, pin = false }: { intro?: boolean; pin?: boolean } = {}) {
  return `(function(){try{var d=document.documentElement,m="auto";try{m=localStorage.getItem(${JSON.stringify(
    MOTION_STORAGE_KEY,
  )})||"auto"}catch(e){}if(m!=="full"&&m!=="reduced")m="auto";d.setAttribute("data-motion",m);var r=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;var on=m==="full"||(m==="auto"&&!r);if(on){d.setAttribute("data-motion-active","");${
    intro
      ? `var s=null;try{s=sessionStorage.getItem(${JSON.stringify(INTRO_STORAGE_KEY)});sessionStorage.setItem(${JSON.stringify(
          INTRO_STORAGE_KEY,
        )},"1")}catch(e){s="1"}d.setAttribute("data-intro",s?"short":"full");`
      : ""
  }try{var n=navigator,c=n.hardwareConcurrency||4,g=n.deviceMemory||4,w=innerWidth,q=(n.connection&&n.connection.saveData)||c<=2||g<=1?"lightweight":w<768||c<6||g<4?"balanced":"high";d.setAttribute("data-motion-quality",q);${
    pin ? `if(q!=="lightweight"&&w>=1024)d.setAttribute("data-pin","");` : ""
  }}catch(e){}}}catch(e){}})();`
}
