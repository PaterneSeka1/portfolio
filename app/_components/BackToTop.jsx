"use client"

import { useEffect, useRef, useState } from "react"
import { ArrowUp } from "lucide-react"
import { useMotionProfile } from "@/shared/motion/hooks/useMotion"

const SHOW_AFTER = 400
const RADIUS = 22
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

/**
 * Floating round "back to top" button (bottom right), shown once the page is
 * scrolled. The ring fills with the reading progress. Scrolls to the very top
 * of the document (not to #main, which sits under the fixed navbar) and moves
 * focus to the main content for keyboard and screen-reader users.
 */
export default function BackToTop({ label }) {
  const { allowed } = useMotionProfile()
  const [visible, setVisible] = useState(false)
  const ringRef = useRef(null)

  useEffect(() => {
    let frame = 0
    // Scrollable distance cached (no layout read per frame).
    let max = 0
    const measure = () => (max = document.documentElement.scrollHeight - window.innerHeight)
    const resize = new ResizeObserver(measure)
    resize.observe(document.body)
    measure()
    const update = () => {
      frame = 0
      const { scrollY } = window
      setVisible(scrollY > SHOW_AFTER)
      const progress = max > 0 ? Math.min(1, scrollY / max) : 0
      if (ringRef.current) ringRef.current.style.strokeDashoffset = String(CIRCUMFERENCE * (1 - progress))
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener("scroll", onScroll, { passive: true })
    const onResize = () => {
      measure()
      onScroll()
    }
    window.addEventListener("resize", onResize)
    return () => {
      cancelAnimationFrame(frame)
      resize.disconnect()
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onResize)
    }
  }, [])

  const goTop = () => {
    window.scrollTo({ top: 0, left: 0, behavior: allowed ? "smooth" : "auto" })
    document.getElementById("main")?.focus({ preventScroll: true })
  }

  return (
    <button
      type="button"
      onClick={goTop}
      aria-label={label}
      title={label}
      tabIndex={visible ? 0 : -1}
      aria-hidden={visible ? undefined : true}
      data-visible={visible ? "" : undefined}
      className="back-to-top group fixed right-4 bottom-4 z-30 inline-flex h-12 w-12 items-center justify-center rounded-full bg-ink/90 text-white shadow-[0_10px_30px_-10px_rgb(0_0_0/0.6)] backdrop-blur-md hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-light sm:right-6 sm:bottom-6"
    >
      <svg viewBox="0 0 48 48" aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full -rotate-90">
        <circle cx="24" cy="24" r={RADIUS} fill="none" stroke="rgb(255 255 255 / 0.15)" strokeWidth="2" />
        <circle
          ref={ringRef}
          cx="24"
          cy="24"
          r={RADIUS}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE}
          className="text-accent-light group-hover:text-white"
        />
      </svg>
      <span className="relative overflow-hidden">
        <ArrowUp size={18} aria-hidden="true" className="back-to-top-arrow block" />
      </span>
    </button>
  )
}
