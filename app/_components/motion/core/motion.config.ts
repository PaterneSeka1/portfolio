import type { MotionProfile, MotionProfileName } from "./motion.types.ts"

/**
 * Motion profiles: one set of components, several intensities.
 * - cinematic: creative portfolio (this site's public pages)
 * - immersive: marketing / showcase site
 * - playful: educational app (springier, quicker)
 * - professional: business app (short, no parallax)
 * - minimal: dashboards (feedback only)
 * - reduced: accessibility, everything static
 */
export const motionProfiles: Record<MotionProfileName, MotionProfile> = {
  cinematic: {
    name: "cinematic",
    duration: 1,
    distance: 1,
    stagger: 1,
    parallax: 1,
    pointer: 1,
    ambient: true,
    intro: "full",
    ease: "enter",
  },
  immersive: {
    name: "immersive",
    duration: 0.85,
    distance: 0.8,
    stagger: 0.85,
    parallax: 0.7,
    pointer: 0.8,
    ambient: true,
    intro: "short",
    ease: "enter",
  },
  playful: {
    name: "playful",
    duration: 0.75,
    distance: 0.9,
    stagger: 0.8,
    parallax: 0.5,
    pointer: 1,
    ambient: true,
    intro: "short",
    ease: "emphasized",
  },
  professional: {
    name: "professional",
    duration: 0.55,
    distance: 0.4,
    stagger: 0.6,
    parallax: 0,
    pointer: 0.3,
    ambient: false,
    intro: "none",
    ease: "expo",
  },
  minimal: {
    name: "minimal",
    duration: 0.4,
    distance: 0.2,
    stagger: 0.4,
    parallax: 0,
    pointer: 0,
    ambient: false,
    intro: "none",
    ease: "standard",
  },
  reduced: {
    name: "reduced",
    duration: 0,
    distance: 0,
    stagger: 0,
    parallax: 0,
    pointer: 0,
    ambient: false,
    intro: "none",
    ease: "standard",
  },
}

export const DEFAULT_PROFILE: MotionProfileName = "cinematic"

/** localStorage key of the user's motion choice (auto | full | reduced). */
export const MOTION_STORAGE_KEY = "pm-motion"

/** sessionStorage key marking that the intro already played in this tab. */
export const INTRO_STORAGE_KEY = "pm-intro"
