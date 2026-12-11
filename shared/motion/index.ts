/**
 * Paterne Motion Kit — public API.
 * The kit has no runtime dependency besides React (and Next.js for the two
 * router adapters marked below), so this barrel does not pull any animation
 * library. Prefer direct imports in Server Components for clarity.
 *
 * Styles: import "./styles/index.css" once (or the individual files).
 */

// Core
export { default as MotionProvider } from "./core/MotionProvider.tsx"
export { default as MotionPreferences } from "./core/MotionPreferences.tsx"
export { motionProfiles, DEFAULT_PROFILE } from "./core/motion.config.ts"
export { revealPresets, resolveReveal } from "./core/motion.presets.ts"
export * from "./core/motion.tokens.ts"
export * from "./core/motion.utils.ts"
export type * from "./core/motion.types.ts"
export { onScrollFrame, createFollowLoop } from "./core/motion.loop.ts"

// Hooks
export { useReducedMotion, useFinePointer, useMotionProfile, useMediaQuery } from "./hooks/useMotion.ts"
export { usePageVisibility } from "./hooks/usePageVisibility.ts"
export { useInViewport } from "./hooks/useInViewport.ts"

// Text
export { default as SplitText } from "./text/SplitText.tsx"
export { default as MaskedText } from "./text/MaskedText.tsx"
export { default as RollingText } from "./text/RollingText.tsx"
export { default as RotatingText } from "./text/RotatingText.tsx"
export { default as TextScramble } from "./text/TextScramble.tsx"

// Scroll
export { default as ScrollReveal } from "./scroll/ScrollReveal.tsx"
export { default as ScrollScene } from "./scroll/ScrollScene.tsx"
export { default as Parallax } from "./scroll/Parallax.tsx"
export { default as ScrollProgress } from "./scroll/ScrollProgress.tsx"
export { default as StickyStory } from "./scroll/StickyStory.tsx"
export { default as ScrollSpy } from "./scroll/ScrollSpy.tsx"

// Interactions
export { default as PointerTilt } from "./interactions/PointerTilt.jsx"
export { default as MagneticButton } from "./interactions/MagneticButton.tsx"
export { default as SpotlightCard } from "./interactions/SpotlightCard.tsx"
export { default as CustomCursor } from "./interactions/CustomCursor.tsx"
export { default as HoverImagePreview } from "./interactions/HoverImagePreview.tsx"

// Transitions
export { default as IntroSequence } from "./transitions/IntroSequence.tsx"

// Visuals & feedback
export { default as InfiniteMarquee } from "./visuals/InfiniteMarquee.tsx"
export { default as AnimatedSVG } from "./visuals/AnimatedSVG.tsx"
export { default as AnimatedCounter } from "./visuals/AnimatedCounter.tsx"
export { default as SuccessCheck } from "./feedback/SuccessCheck.tsx"

// Next.js-specific: core/MotionObserver.jsx (router-aware, next/navigation) and
// transitions/PageTransition.jsx (relies on the React canary bundled by Next.js
// for <ViewTransition>; SharedElement itself is plain React). Import them from
// their files directly.

// V2 — Motion Lab primitives (Lot 11). Client islands except TextWave,
// ImageSliceReveal and AuroraBackground (Server Components, CSS only).
export { default as TextWave } from "./text/TextWave.tsx"
export { default as CharacterDisplacement } from "./text/CharacterDisplacement.tsx"
export { default as ImageTrail } from "./images/ImageTrail.tsx"
export { default as LiquidImage } from "./images/LiquidImage.tsx"
export { default as ImageSliceReveal } from "./images/ImageSliceReveal.tsx"
export { default as ParticleField } from "./backgrounds/ParticleField.tsx"
export { default as AuroraBackground } from "./backgrounds/AuroraBackground.tsx"
export { default as FlowField } from "./creative/FlowField.tsx"

// Registry (pure data, no React): ids, files, dependencies, props, licences.
export { motionRegistry, REGISTRY_CATEGORIES, getRegistryEntry } from "./registry/motion.registry.ts"
export type { MotionRegistryEntry, MotionCategory } from "./registry/motion.registry.ts"
