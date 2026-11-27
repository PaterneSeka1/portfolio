/**
 * Paterne Motion Kit — shared types.
 * Convention: every duration / delay / stagger of the public API is expressed
 * in MILLISECONDS (same unit as CSS custom properties). Distances are pixels
 * unless the name says otherwise (`Percent`, `Vh`).
 */

export type MotionProfileName = "cinematic" | "immersive" | "playful" | "professional" | "minimal" | "reduced"

/** User choice: follow the OS setting, force full motion, or force reduced motion. */
export type MotionMode = "auto" | "full" | "reduced"

export type RevealVariant =
  | "fade"
  | "fade-up"
  | "fade-down"
  | "fade-left"
  | "fade-right"
  | "scale"
  | "blur"
  | "mask"
  | "clip"
  | "image"

export type RevealIntensity = "subtle" | "normal" | "strong"

export type CubicBezier = readonly [number, number, number, number]

export interface MotionProfile {
  name: MotionProfileName
  /** Multiplier applied to every duration token. */
  duration: number
  /** Multiplier applied to every distance token. */
  distance: number
  /** Multiplier applied to every stagger token. */
  stagger: number
  /** 0…1 strength of scroll parallax. */
  parallax: number
  /** 0…1 strength of pointer effects (tilt, magnetic, spotlight). */
  pointer: number
  /** Whether ambient / looping animations (marquee, glow) may run. */
  ambient: boolean
  /** Intro sequence allowed on first visit. */
  intro: "full" | "short" | "none"
  /** Default easing name for entrances. */
  ease: EasingName
}

export type EasingName = "standard" | "enter" | "expo" | "exit" | "emphasized" | "mask" | "linear"

export interface RevealOptions {
  variant?: RevealVariant
  intensity?: RevealIntensity
  /** ms */
  duration?: number
  /** ms */
  delay?: number
  /** Sibling index used for the stagger. */
  index?: number
  /** ms between siblings */
  stagger?: number
  easing?: EasingName
  /** Replays every time the element re-enters the viewport. */
  repeat?: boolean
}
