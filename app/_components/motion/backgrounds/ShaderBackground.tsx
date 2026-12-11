"use client"

import { useEffect, useRef, useState, type CSSProperties } from "react"
import { createGLSurface } from "../engines/webgl-adapter.ts"
import { getVelocity, trackVelocity } from "../core/motion.velocity.ts"
import { useMotionQuality, useReducedMotion } from "../hooks/useMotion.ts"
import { shaderPresets, type ShaderPreset } from "./shaders.ts"

type RGB = [number, number, number]

const hexToRgb = (hex: string): RGB => {
  const value = hex.replace("#", "")
  const n = parseInt(value.length === 3 ? value.replace(/./g, (c) => c + c) : value, 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

/**
 * Living WebGL background (V2). Decorative, aria-hidden, pointer-events none.
 * - preset: "blueprint" (mesh gradient + warped blueprint grid), "aurora", "ripple-grid".
 * - colors: [deep, mid, accent] hex.
 * - Reacts to the pointer (halo), the scroll velocity and the progress of the
 *   enclosing scene (`--seq-progress` of a ScrollSequence, else `--progress`
 *   of a ScrollScene).
 * - Starts after the page is idle (never competes with LCP), fades in.
 * - Rendered at a fraction of the resolution (`resolution`), DPR capped by
 *   the graphics tier, paused off-screen and in hidden tabs.
 * - Fallback: the CSS `fallbackClassName` layer (always rendered underneath):
 *   no WebGL, lightweight tier, reduced motion, context lost, shader error.
 */
export default function ShaderBackground({
  preset = "blueprint",
  colors = ["#09131e", "#133a7c", "#7cb2ff"],
  intensity = 1,
  resolution = 0.6,
  className = "",
  fallbackClassName = "",
  style,
}: {
  preset?: ShaderPreset
  colors?: [string, string, string]
  intensity?: number
  resolution?: number
  className?: string
  fallbackClassName?: string
  style?: CSSProperties
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const { settings } = useMotionQuality()
  const reduced = useReducedMotion()
  const [ready, setReady] = useState(false)
  const enabled = settings.webgl && !reduced
  const key = colors.join()

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !enabled) return
    let surface: ReturnType<typeof createGLSurface> | null = null
    let cancelled = false
    const stopVelocity = trackVelocity()
    const host = canvas.closest<HTMLElement>("[data-sequence], [data-scene]")
    const palette = key.split(",").map(hexToRgb)
    let velocity = 0
    const progress = () => {
      if (!host) return 0
      const value = host.style.getPropertyValue("--seq-progress") || host.style.getPropertyValue("--progress")
      return Number(value) || 0
    }
    const start = () => {
      if (cancelled) return
      surface = createGLSurface(canvas, {
        fragment: shaderPresets[preset],
        dprMax: settings.dprMax,
        resolution,
        uniforms: () => {
          velocity += (getVelocity().velocity / 60 - velocity) * 0.1
          return { u_progress: progress(), u_velocity: velocity, u_intensity: intensity, u_c1: palette[0], u_c2: palette[1], u_c3: palette[2] }
        },
        onContextLost: () => setReady(false),
        onRestored: () => !cancelled && setReady(true),
        onError: () => setReady(false),
      })
      if (surface.ok) requestAnimationFrame(() => !cancelled && setReady(true))
    }
    const idle = window.requestIdleCallback?.(start, { timeout: 1200 }) ?? window.setTimeout(start, 300)
    return () => {
      cancelled = true
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle)
      else window.clearTimeout(idle)
      surface?.destroy()
      stopVelocity()
      setReady(false)
    }
  }, [enabled, preset, key, intensity, resolution, settings.dprMax])

  return (
    <div aria-hidden="true" className={`pm-shader-bg pointer-events-none ${className}`} style={style}>
      <div className={`pm-shader-fallback ${fallbackClassName}`} />
      {enabled && <canvas ref={canvasRef} className="pm-shader-canvas" data-ready={ready ? "" : undefined} />}
    </div>
  )
}
