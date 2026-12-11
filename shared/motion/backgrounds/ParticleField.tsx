"use client"

import { useEffect, useRef, type CSSProperties } from "react"
import { useMotionQuality, useReducedMotion } from "../hooks/useMotion.ts"

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
}

/**
 * Particle field (V2, Canvas 2D): drifting dots linked by thin lines when
 * close, pushed away by the pointer. Decorative (aria-hidden), fills its
 * positioned parent.
 *
 * - Budget: `count` × the graphics tier (`useMotionQuality().settings.particles`:
 *   high 1, balanced 0.5, lightweight 0.25); DPR capped by the tier.
 * - Paused off-screen (IntersectionObserver) and in hidden tabs (rAF).
 * - Reduced motion: a single still frame (a quarter of the particles).
 * - Pointer repulsion on fine pointers only.
 * - Full cleanup (rAF, observers, listeners).
 *
 * Props: count (default 70), linkDistance (px, default 120), speed (px per
 * frame at 60 fps, default 0.35), repulsion (radius px, 0 = off, default
 * 100), color (CSS colour, default "#7cb2ff"), dotSize (px, default 1.6),
 * className, style.
 */
export default function ParticleField({
  count = 70,
  linkDistance = 120,
  speed = 0.35,
  repulsion = 100,
  color = "#7cb2ff",
  dotSize = 1.6,
  className = "",
  style,
}: {
  count?: number
  linkDistance?: number
  speed?: number
  repulsion?: number
  color?: string
  dotSize?: number
  className?: string
  style?: CSSProperties
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const { settings } = useMotionQuality()
  const reduced = useReducedMotion()
  const budget = reduced ? Math.round(count * 0.25) : Math.round(count * settings.particles)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext("2d")
    if (!canvas || !context) return
    const still = reduced || settings.particles === 0
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches
    let width = 0
    let height = 0
    let frame = 0
    let visible = true
    let particles: Particle[] = []
    const pointer = { x: -9999, y: -9999 }

    const spawn = (): Particle => {
      const angle = Math.random() * Math.PI * 2
      const velocity = speed * (0.4 + Math.random() * 0.6)
      return { x: Math.random() * width, y: Math.random() * height, vx: Math.cos(angle) * velocity, vy: Math.sin(angle) * velocity }
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, settings.dprMax)
      width = canvas.clientWidth
      height = canvas.clientHeight
      canvas.width = Math.max(1, Math.round(width * dpr))
      canvas.height = Math.max(1, Math.round(height * dpr))
      context.setTransform(dpr, 0, 0, dpr, 0, 0)
      if (particles.length !== budget) particles = Array.from({ length: budget }, spawn)
      else particles.forEach((p) => ((p.x = Math.min(p.x, width)), (p.y = Math.min(p.y, height))))
      if (still) draw()
    }

    const draw = () => {
      context.clearRect(0, 0, width, height)
      context.fillStyle = color
      context.strokeStyle = color
      context.lineWidth = 0.6
      for (let i = 0; i < particles.length; i++) {
        const a = particles[i]
        for (let j = i + 1; j < particles.length; j++) {
          const b = particles[j]
          const dx = a.x - b.x
          const dy = a.y - b.y
          const d2 = dx * dx + dy * dy
          if (d2 < linkDistance * linkDistance) {
            context.globalAlpha = (1 - Math.sqrt(d2) / linkDistance) * 0.45
            context.beginPath()
            context.moveTo(a.x, a.y)
            context.lineTo(b.x, b.y)
            context.stroke()
          }
        }
      }
      context.globalAlpha = 0.9
      for (const p of particles) {
        context.beginPath()
        context.arc(p.x, p.y, dotSize, 0, Math.PI * 2)
        context.fill()
      }
      context.globalAlpha = 1
    }

    const step = () => {
      frame = 0
      if (!visible) return
      for (const p of particles) {
        if (repulsion > 0) {
          const dx = p.x - pointer.x
          const dy = p.y - pointer.y
          const d = Math.hypot(dx, dy)
          if (d < repulsion && d > 0.01) {
            const force = (1 - d / repulsion) * 1.6
            p.x += (dx / d) * force
            p.y += (dy / d) * force
          }
        }
        p.x += p.vx
        p.y += p.vy
        if (p.x < 0 || p.x > width) p.vx *= -1
        if (p.y < 0 || p.y > height) p.vy *= -1
        p.x = Math.max(0, Math.min(width, p.x))
        p.y = Math.max(0, Math.min(height, p.y))
      }
      draw()
      frame = requestAnimationFrame(step)
    }
    const play = () => {
      if (!still && !frame && visible) frame = requestAnimationFrame(step)
    }

    const onMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      pointer.x = event.clientX - rect.left
      pointer.y = event.clientY - rect.top
    }
    const onLeave = () => {
      pointer.x = -9999
      pointer.y = -9999
    }

    resize()
    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(canvas)
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      play()
    })
    visibility.observe(canvas)
    if (fine && !still && repulsion > 0) {
      window.addEventListener("pointermove", onMove, { passive: true })
      document.documentElement.addEventListener("pointerleave", onLeave)
    }
    play()
    return () => {
      cancelAnimationFrame(frame)
      resizeObserver.disconnect()
      visibility.disconnect()
      window.removeEventListener("pointermove", onMove)
      document.documentElement.removeEventListener("pointerleave", onLeave)
      context.clearRect(0, 0, canvas.width, canvas.height)
    }
  }, [budget, reduced, settings.particles, settings.dprMax, linkDistance, speed, repulsion, color, dotSize])

  return <canvas ref={canvasRef} aria-hidden="true" className={`pm-particles ${className}`} style={style} data-particles={budget} />
}
