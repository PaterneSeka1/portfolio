"use client"

import { Children, useRef, type CSSProperties, type ReactNode } from "react"
import { useGsapScene } from "../engines/gsap-adapter.ts"
import { useMotionQuality, useReducedMotion } from "../hooks/useMotion.ts"

/**
 * Horizontal gallery driven by the vertical scroll (V2, desktop).
 * Children: <li data-gallery-item> slides (the track is a <ul>). Inside a slide, elements
 * marked `data-gallery-parallax="<px>"` drift horizontally at their own speed.
 *
 * - Pinned layout (<html data-pin>, wide screens): CSS sticky inside a section
 *   whose height is reserved from first paint (slides × `slideWidth` + gaps,
 *   see styles/scenes.css), so the page never grows after load; GSAP only
 *   scrubs the horizontal movement. The track slides from right to left; exposes --gallery-progress (0…1) and
 *   data-gallery-index (slide centred) for counters and progress bars.
 * - Otherwise (phones, tablets, lightweight tier): a native horizontal
 *   scroller with scroll-snap — swipe, trackpad, or keyboard (focusable).
 * - Reduced motion: the same native scroller, no pin.
 * The vertical scroll is only borrowed for the length of the track and gives
 * back control immediately after; links stay ordinary links.
 */
export default function HorizontalGallery({
  label,
  slideWidth = "min(72vw, 68rem)",
  gap = "clamp(1rem, 3vw, 2.5rem)",
  className = "",
  trackClassName = "",
  style,
  header,
  footer,
  children,
}: {
  /** Accessible name of the scroller (region). */
  label: string
  /** CSS width of one slide (must match the slides' own width): reserves the pinned height. */
  slideWidth?: string
  /** CSS gap between slides. */
  gap?: string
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
          end: "bottom bottom",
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
    <section
      ref={ref}
      data-gallery=""
      aria-label={label}
      className={`pm-gallery ${className}`}
      style={{ "--gallery-count": Children.count(children), "--slide-w": slideWidth, "--gallery-gap": gap, ...style } as CSSProperties}
    >
      <div className="pm-gallery-sticky">
      {header}
      <ul
        data-gallery-track=""
        // Focusable so keyboard users can scroll the native (unpinned) version.
        tabIndex={0}
        aria-label={label}
        className={`pm-gallery-track ${trackClassName}`}
      >
        {children}
      </ul>
      {footer}
      </div>
    </section>
  )
}
