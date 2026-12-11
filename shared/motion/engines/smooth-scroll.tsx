"use client"

/**
 * Inertial smooth scrolling (Lenis), V2 — optional engine.
 * Mounted only when ALL of these hold: the profile unlocks `smoothScroll`,
 * motion is allowed, the pointer is fine (mouse / trackpad: touch scrolling
 * stays native) and the graphics tier allows it. The page keeps its native
 * scrollbar, keyboard scrolling, anchors, find-in-page and scroll restoration:
 * Lenis only smooths wheel input. It pauses while the page is scroll-locked
 * (menu, modal: `overflow: hidden` on <html>) and syncs ScrollTrigger.
 *
 * Licence: MIT (darkroom.engineering).
 */
import { useEffect } from "react"
import { useMotionQuality } from "../hooks/useMotion.ts"
import { getLoadedGsap } from "./gsap-adapter.ts"

export interface SmoothScrollOptions {
  /** Interpolation per frame (0…1). Higher = snappier. */
  lerp?: number
  /** Wheel distance multiplier. */
  wheelMultiplier?: number
}

type LenisInstance = InstanceType<typeof import("lenis").default>
let instance: LenisInstance | null = null
/** Running Lenis instance, or null (touch, reduced motion, lightweight tier). */
export const getSmoothScroll = () => instance

export default function SmoothScroll({ lerp = 0.11, wheelMultiplier = 1 }: SmoothScrollOptions) {
  const { settings } = useMotionQuality()
  const enabled = settings.smoothScroll

  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    let frame = 0
    let destroy = () => {}
    import("lenis").then(({ default: Lenis }) => {
      if (cancelled) return
      const lenis = new Lenis({ lerp, wheelMultiplier, anchors: true, autoRaf: false, syncTouch: false })
      const root = document.documentElement
      root.setAttribute("data-smooth-scroll", "")
      instance = lenis
      const raf = (time: number) => {
        lenis.raf(time)
        frame = requestAnimationFrame(raf)
      }
      frame = requestAnimationFrame(raf)
      const onScroll = () => getLoadedGsap()?.ScrollTrigger.update()
      lenis.on("scroll", onScroll)
      // Scroll lock (mobile menu, dialogs) or motion turned off: stop smoothing.
      const sync = () => {
        const locked = root.style.overflow === "hidden" || !root.hasAttribute("data-motion-active")
        if (locked) lenis.stop()
        else lenis.start()
      }
      const observer = new MutationObserver(sync)
      observer.observe(root, { attributes: true, attributeFilter: ["style", "data-motion-active"] })
      destroy = () => {
        observer.disconnect()
        cancelAnimationFrame(frame)
        lenis.destroy()
        if (instance === lenis) instance = null
        root.removeAttribute("data-smooth-scroll")
      }
    })
    return () => {
      cancelled = true
      destroy()
    }
  }, [enabled, lerp, wheelMultiplier])

  return null
}
