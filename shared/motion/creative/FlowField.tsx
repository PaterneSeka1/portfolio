"use client"

import { useEffect, useRef, type CSSProperties } from "react"
import { useMotionQuality, useReducedMotion } from "../hooks/useMotion.ts"

/** Smooth pseudo-noise angle field (cheap, no lookup table). */
export function flowAngle(x: number, y: number, scale: number, time: number) {
  return (Math.sin(x * scale + time) + Math.cos(y * scale * 1.3 - time * 0.7) + Math.sin((x + y) * scale * 0.5)) * Math.PI * 0.66
}

/**
 * Flow field (V2, creative coding, Canvas 2D): agents follow an evolving
 * angle field and leave fading trails — generative ink for heroes and
 * section dividers. Decorative (aria-hidden), fills its positioned parent.
 *
 * - Budget: `agents` × the graphics tier (`settings.particles`), DPR capped.
 * - Paused off-screen and in hidden tabs; full cleanup.
 * - Reduced motion: one still frame of short strokes (no animation).
 *
 * Props: agents (default 260), speed (px per frame, default 1.2), scale
 * (field frequency, default 0.004), fade (0…1 trail fade per frame, default
 * 0.05), color (CSS colour, default "#7cb2ff"), background (CSS colour used to
 * fade trails, default "#09131e"), lineWidth (px, default 1), className, style.
 */
export default function FlowField({
  agents = 260,
  speed = 1.2,
  scale = 0.004,
  fade = 0.05,
  color = "#7cb2ff",
  background = "#09131e",
  lineWidth = 1,
  className = "",
  style,
}: {
  agents?: number
  speed?: number
  scale?: number
  fade?: number
  color?: string
  background?: string
  lineWidth?: number
  className?: string
  style?: CSSProperties
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const { settings } = useMotionQuality()
  const reduced = useReducedMotion()
  const budget = reduced ? Math.round(agents * 0.25) : Math.round(agents * settings.particles)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext("2d")
    if (!canvas || !context) return
    const still = reduced || settings.particles === 0
    let width = 0
    let height = 0
    let frame = 0
    let visible = true
    let time = 0
    let points: { x: number; y: number; life: number }[] = []
    const spawn = () => ({ x: Math.random() * width, y: Math.random() * height, life: 60 + Math.random() * 180 })

    const paintStill = () => {
      context.fillStyle = background
      context.fillRect(0, 0, width, height)
      context.strokeStyle = color
      context.globalAlpha = 0.5
      for (const p of points) {
        const angle = flowAngle(p.x, p.y, scale, 0)
        context.beginPath()
        context.moveTo(p.x, p.y)
        context.lineTo(p.x + Math.cos(angle) * 14, p.y + Math.sin(angle) * 14)
        context.stroke()
      }
      context.globalAlpha = 1
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, settings.dprMax)
      width = canvas.clientWidth
      height = canvas.clientHeight
      canvas.width = Math.max(1, Math.round(width * dpr))
      canvas.height = Math.max(1, Math.round(height * dpr))
      context.setTransform(dpr, 0, 0, dpr, 0, 0)
      context.lineWidth = lineWidth
      context.lineCap = "round"
      points = Array.from({ length: budget }, spawn)
      context.fillStyle = background
      context.fillRect(0, 0, width, height)
      if (still) paintStill()
    }

    const step = () => {
      frame = 0
      if (!visible) return
      time += 0.004
      context.globalAlpha = fade
      context.fillStyle = background
      context.fillRect(0, 0, width, height)
      context.globalAlpha = 0.7
      context.strokeStyle = color
      context.beginPath()
      for (const p of points) {
        const angle = flowAngle(p.x, p.y, scale, time)
        const nx = p.x + Math.cos(angle) * speed
        const ny = p.y + Math.sin(angle) * speed
        context.moveTo(p.x, p.y)
        context.lineTo(nx, ny)
        p.x = nx
        p.y = ny
        p.life -= 1
        if (p.life <= 0 || nx < 0 || ny < 0 || nx > width || ny > height) Object.assign(p, spawn())
      }
      context.stroke()
      context.globalAlpha = 1
      frame = requestAnimationFrame(step)
    }
    const play = () => {
      if (!still && !frame && visible) frame = requestAnimationFrame(step)
    }

    resize()
    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(canvas)
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      play()
    })
    visibility.observe(canvas)
    play()
    return () => {
      cancelAnimationFrame(frame)
      resizeObserver.disconnect()
      visibility.disconnect()
    }
  }, [budget, reduced, settings.particles, settings.dprMax, speed, scale, fade, color, background, lineWidth])

  return <canvas ref={canvasRef} aria-hidden="true" className={`pm-flow ${className}`} style={style} data-agents={budget} />
}
