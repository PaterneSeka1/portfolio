"use client"

import { useEffect, useRef, type CSSProperties, type ElementType } from "react"
import { createFollowLoop } from "../core/motion.loop.ts"
import { splitText } from "../core/motion.utils.ts"
import { useReducedMotion } from "../hooks/useMotion.ts"

/**
 * Letters pushed away by the pointer (V2, creative typography). Each letter
 * moves away from the pointer inside `radius` (quadratic falloff) and tilts a
 * little, then springs back when the pointer leaves.
 *
 * - Letter rest positions are measured with offsetLeft/offsetTop (not
 *   affected by transforms: no feedback loop), again on resize / font load.
 * - One rAF loop that stops as soon as every letter is at rest.
 * - Fine pointers only, motion allowed only. Touch, keyboard and reduced
 *   motion: plain static text.
 * - The full text is read once (sr-only copy); letters are aria-hidden.
 *
 * Props: text, radius (px, default 120), strength (px, default 28), rotate
 * (deg, default 12), follow (0…1, default 0.15), as, className.
 */
export default function CharacterDisplacement({
  as: Tag = "p",
  text,
  radius = 120,
  strength = 28,
  rotate = 12,
  follow = 0.15,
  className = "",
  style,
}: {
  as?: ElementType
  text: string
  radius?: number
  strength?: number
  rotate?: number
  follow?: number
  className?: string
  style?: CSSProperties
}) {
  const ref = useRef<HTMLElement>(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    const root = ref.current
    if (!root || reduced) return
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)")
    if (!fine.matches) return
    const chars = Array.from(root.querySelectorAll<HTMLElement>(".pm-disp-char"))
    let centers: { x: number; y: number }[] = []
    const current = chars.map(() => ({ x: 0, y: 0, r: 0 }))
    const pointer = { x: 0, y: 0, inside: false }

    const measure = () => {
      centers = chars.map((char) => {
        let x = char.offsetWidth / 2
        let y = char.offsetHeight / 2
        let node: HTMLElement | null = char
        while (node && node !== root) {
          x += node.offsetLeft
          y += node.offsetTop
          node = node.offsetParent as HTMLElement | null
        }
        return { x, y }
      })
    }

    const loop = createFollowLoop(() => {
      let moving = false
      chars.forEach((char, index) => {
        const center = centers[index]
        let tx = 0
        let ty = 0
        let tr = 0
        if (pointer.inside && center) {
          const dx = center.x - pointer.x
          const dy = center.y - pointer.y
          const distance = Math.hypot(dx, dy)
          if (distance < radius) {
            const force = (1 - distance / radius) ** 2
            const nx = distance > 0.01 ? dx / distance : 0
            const ny = distance > 0.01 ? dy / distance : -1
            tx = nx * force * strength
            ty = ny * force * strength
            tr = nx * force * rotate
          }
        }
        const c = current[index]
        c.x += (tx - c.x) * follow
        c.y += (ty - c.y) * follow
        c.r += (tr - c.r) * follow
        if (Math.abs(tx - c.x) > 0.05 || Math.abs(ty - c.y) > 0.05 || Math.abs(tr - c.r) > 0.05) moving = true
        char.style.transform = `translate3d(${c.x.toFixed(2)}px,${c.y.toFixed(2)}px,0) rotate(${c.r.toFixed(2)}deg)`
      })
      return moving
    })

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return
      const rect = root.getBoundingClientRect()
      pointer.x = event.clientX - rect.left
      pointer.y = event.clientY - rect.top
      pointer.inside =
        pointer.x > -radius && pointer.y > -radius && pointer.x < rect.width + radius && pointer.y < rect.height + radius
      loop.start()
    }
    const onLeave = () => {
      pointer.inside = false
      loop.start()
    }

    measure()
    const resize = new ResizeObserver(measure)
    resize.observe(root)
    document.fonts?.ready.then(measure).catch(() => {})
    window.addEventListener("pointermove", onMove, { passive: true })
    document.documentElement.addEventListener("pointerleave", onLeave)
    return () => {
      loop.stop()
      resize.disconnect()
      window.removeEventListener("pointermove", onMove)
      document.documentElement.removeEventListener("pointerleave", onLeave)
      chars.forEach((char) => (char.style.transform = ""))
    }
  }, [reduced, radius, strength, rotate, follow, text])

  return (
    <Tag ref={ref} className={`pm-disp ${className}`} style={style}>
      <span className="pm-sr-only">{text}</span>
      <span aria-hidden="true">
        {splitText(text).map((token, key) =>
          token.type === "space" ? (
            " "
          ) : (
            <span key={key} className="pm-disp-word">
              {token.chars.map((char, i) => (
                <span key={i} className="pm-disp-char">
                  {char}
                </span>
              ))}
            </span>
          ),
        )}
      </span>
    </Tag>
  )
}
