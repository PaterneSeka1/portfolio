"use client"

import { useEffect, useRef, useState, type CSSProperties, type ElementType, type ReactNode } from "react"
import { useGsapScene } from "../engines/gsap-adapter.ts"
import { useMotionQuality, useReducedMotion } from "../hooks/useMotion.ts"

/**
 * Cards stacking on scroll (R2-13, V2). Each direct child marked
 * `data-stack-item` (give it style --i: index) sticks under the previous one;
 * while the next card slides over it, the covered card recedes (scale,
 * perspective tilt, dimming). Works on phones too: cards must stay compact
 * (the kit caps them at the viewport height) — put long details in the page
 * the card links to, never inside a stacked card.
 *
 * Layers: CSS sticky does the stacking (works without JS); GSAP scrubs the
 * recede effect when the profile allows scrubbing. The root exposes
 * data-stack-index (active card) and --stack-progress for an indicator.
 * Reduced motion: a plain list, nothing sticks, nothing is covered.
 * Fit check (audit M4): when a card's content is taller than the space left
 * under the stack (landscape phone, 200 % text, long title), the list falls
 * back to natural height (data-stack-loose): no card is cut or covered.
 *
 * Props: depth (scale lost per covered level, default 0.06), tilt (deg, default 6).
 */
export default function StackedCards({
  as: Tag = "ol",
  depth = 0.06,
  tilt = 6,
  className = "",
  style,
  children,
  ...props
}: {
  as?: ElementType
  depth?: number
  tilt?: number
  className?: string
  style?: CSSProperties
  children?: ReactNode
  [key: string]: unknown
}) {
  const ref = useRef<HTMLElement>(null)
  const { settings, profile } = useMotionQuality()
  const reduced = useReducedMotion()
  const [loose, setLoose] = useState(false)
  const enabled = !reduced && !loose && profile.capabilities.scrub && settings.quality !== "lightweight"

  useEffect(() => {
    const root = ref.current
    if (!root || reduced) return
    const check = () => {
      const top = parseFloat(getComputedStyle(root).getPropertyValue("--stack-top")) || 6
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
      const available = window.innerHeight - top * rem - 2 * rem
      const cards = Array.from(root.querySelectorAll<HTMLElement>(":scope > [data-stack-item] [data-stack-card]"))
      // scrollHeight is the natural content height, even when max-height clips it.
      setLoose(cards.some((card) => card.scrollHeight > available + 1))
    }
    const observer = new ResizeObserver(check)
    observer.observe(root)
    window.addEventListener("resize", check)
    check()
    return () => {
      observer.disconnect()
      window.removeEventListener("resize", check)
    }
  }, [reduced])

  useGsapScene(
    ref,
    ({ gsap, ScrollTrigger, root }) => {
      const items = Array.from(root.querySelectorAll<HTMLElement>(":scope > [data-stack-item]"))
      const total = items.length
      items.forEach((item, index) => {
        const card = item.querySelector<HTMLElement>("[data-stack-card]") ?? item
        const next = items[index + 1]
        if (next) {
          const levels = total - 1 - index
          gsap.fromTo(card, { scale: 1, rotationX: 0, filter: "brightness(1) saturate(1)" }, {
            scale: 1 - depth * Math.min(levels, 3),
            rotationX: -tilt,
            filter: "brightness(0.55) saturate(0.8)",
            transformOrigin: "50% 0%",
            ease: "none",
            scrollTrigger: { trigger: next, start: "top bottom", end: "top 20%", scrub: true },
          })
        }
        ScrollTrigger.create({
          trigger: item,
          start: "top 55%",
          end: "bottom 55%",
          onToggle: (self) => {
            if (self.isActive) {
              root.setAttribute("data-stack-index", String(index))
              root.style.setProperty("--stack-progress", String(total > 1 ? index / (total - 1) : 1))
            }
          },
        })
      })
      root.setAttribute("data-stack-ready", "")
      return () => root.removeAttribute("data-stack-ready")
    },
    { enabled, deps: [depth, tilt] },
  )

  return (
    <Tag ref={ref} data-stack="" data-stack-loose={loose ? "" : undefined} className={`pm-stacked ${className}`} style={{ perspective: "1600px", ...style }} {...props}>
      {children}
    </Tag>
  )
}
