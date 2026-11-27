"use client"

import { useRef, type CSSProperties, type ReactNode } from "react"
import { useGsapScene } from "../engines/gsap-adapter.ts"
import { useMotionQuality, useReducedMotion } from "../hooks/useMotion.ts"

/**
 * Horizontal gallery driven by the vertical scroll (V2, desktop).
 * Children: a list of slides (`data-gallery-item`). Inside a slide, elements
 * marked `data-gallery-parallax="<px>"` drift horizontally at their own speed.
 *
 * - Pinned layout (<html data-pin>, wide screens): the section pins while the
 *   track slides from right to left; exposes --gallery-progress (0…1) and
 *   data-gallery-index (slide centred) for counters and progress bars.
 * - Otherwise (phones, tablets, lightweight tier): a native horizontal
 *   scroller with scroll-snap — swipe, trackpad, or keyboard (focusable).
 * - Reduced motion: the same native scroller, no pin.
 * The vertical scroll is only borrowed for the length of the track and gives
 * back control immediately after; links stay ordinary links.
 */
export default function HorizontalGallery({
  label,
  className = "",
  trackClassName = "",
  style,
  header,
  footer,
  children,
}: {
  /** Accessible name of the scroller (region). */
  label: string
  className?: string
  trackClassName?: string
  style?: CSSProperties
  header?: ReactNode
  footer?: ReactNode
  children?: ReactNode
}) {
  const ref = useRef<HTMLElement>(null)
  const { settings } = useMotionQuality()
  const reduced = useReducedMotion()
  const enabled = settings.pin && !reduced

  useGsapScene(
    ref,
    ({ gsap, root }) => {
      const track = root.querySelector<HTMLElement>("[data-gallery-track]")
      if (!track) return
      const items = Array.from(track.querySelectorAll<HTMLElement>("[data-gallery-item]"))
      const distance = () => Math.max(0, track.scrollWidth - track.clientWidth)
      root.setAttribute("data-gallery-pinned", "")
      const tween = gsap.to(track, {
        x: () => -distance(),
        ease: "none",
        scrollTrigger: {
          trigger: root,
          start: "top top",
          end: () => `+=${distance()}`,
          pin: true,
          scrub: 0.5,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            root.style.setProperty("--gallery-progress", self.progress.toFixed(4))
            const index = Math.min(items.length - 1, Math.round(self.progress * (items.length - 1)))
            root.setAttribute("data-gallery-index", String(index))
          },
        },
      })
      // Inner parallax: each layer drifts against the track movement.
      for (const layer of Array.from(track.querySelectorAll<HTMLElement>("[data-gallery-parallax]"))) {
        const amount = Number(layer.dataset.galleryParallax) || 60
        gsap.fromTo(
          layer,
          { x: amount },
          {
            x: -amount,
            ease: "none",
            scrollTrigger: { trigger: layer, containerAnimation: tween, start: "left right", end: "right left", scrub: true },
          },
        )
      }
      return () => root.removeAttribute("data-gallery-pinned")
    },
    { enabled },
  )

  return (
    <section ref={ref} data-gallery="" aria-label={label} className={`pm-gallery ${className}`} style={style}>
      {header}
      <div
        data-gallery-track=""
        // Focusable so keyboard users can scroll the native (unpinned) version.
        tabIndex={0}
        role="group"
        aria-label={label}
        className={`pm-gallery-track ${trackClassName}`}
      >
        {children}
      </div>
      {footer}
    </section>
  )
}
