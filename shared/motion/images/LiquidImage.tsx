"use client"

import { useEffect, useRef, useState, type CSSProperties } from "react"
import { createGLSurface } from "../engines/webgl-adapter.ts"
import { liquidImageShader } from "../backgrounds/shaders.ts"
import { useMotionQuality, useReducedMotion } from "../hooks/useMotion.ts"

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.decoding = "async"
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error(`LiquidImage: cannot load ${src}`))
    image.src = src
  })
}

/**
 * Liquid image (V2, WebGL): on hover the picture ripples around the pointer
 * with a slight RGB split proportional to the pointer speed; with `nextSrc`
 * it melts into a second image (noisy wipe).
 *
 * - The real <img> (alt text, LCP, no JS) is always rendered: the WebGL
 *   canvas fades in above it once the textures are ready, and the <img>
 *   stays the fallback for no WebGL, lightweight tier, reduced motion,
 *   context loss or load errors (then a CSS cross-fade shows `nextSrc`).
 * - Transition: controlled by `showNext` when given, otherwise by hover.
 * - Paused off-screen / hidden tab; full cleanup (createGLSurface).
 * - Both images should share the same aspect ratio (cover-fitted with the
 *   size of the first one). Same-origin images (or CORS-enabled) only.
 *
 * Props: src, alt, nextSrc, showNext, intensity (0…2, default 1), duration
 * (ms of the transition, default 900), className, style.
 */
export default function LiquidImage({
  src,
  alt,
  nextSrc,
  showNext,
  intensity = 1,
  duration = 900,
  className = "",
  style,
}: {
  src: string
  alt: string
  nextSrc?: string
  showNext?: boolean
  intensity?: number
  duration?: number
  className?: string
  style?: CSSProperties
}) {
  const rootRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const { settings } = useMotionQuality()
  const reduced = useReducedMotion()
  const [ready, setReady] = useState(false)
  const [hovered, setHovered] = useState(false)
  const enabled = settings.webgl && !reduced
  const next = nextSrc ? (showNext ?? hovered) : false
  // Values read by the render loop without recreating the GL surface.
  const live = useRef({ hover: 0, mix: 0, intensity, duration, hovered, next })
  useEffect(() => {
    Object.assign(live.current, { intensity, duration, hovered, next })
  }, [intensity, duration, hovered, next])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !enabled) return
    let cancelled = false
    let surface: ReturnType<typeof createGLSurface> | null = null
    let last = performance.now()
    Promise.all([loadImage(src), loadImage(nextSrc ?? src)])
      .then(([first, second]) => {
        if (cancelled) return
        surface = createGLSurface(canvas, {
          fragment: liquidImageShader,
          dprMax: settings.dprMax,
          textures: [first, second],
          uniforms: () => {
            const now = performance.now()
            const dt = Math.min(64, now - last)
            last = now
            const state = live.current
            state.hover += ((state.hovered ? 1 : 0) - state.hover) * 0.08
            const step = dt / Math.max(1, state.duration)
            state.mix = state.next ? Math.min(1, state.mix + step) : Math.max(0, state.mix - step)
            const eased = state.mix * state.mix * (3 - 2 * state.mix)
            return { u_hover: state.hover * state.intensity, u_mix: eased, u_img: [first.naturalWidth, first.naturalHeight] }
          },
          onContextLost: () => setReady(false),
        onRestored: () => !cancelled && setReady(true),
          onError: () => setReady(false),
        })
        if (surface.ok) requestAnimationFrame(() => !cancelled && setReady(true))
      })
      .catch(() => !cancelled && setReady(false))
    return () => {
      cancelled = true
      surface?.destroy()
      setReady(false)
    }
  }, [enabled, src, nextSrc, settings.dprMax])

  return (
    <div
      ref={rootRef}
      className={`pm-liquid ${className}`}
      style={style}
      data-next={next ? "" : undefined}
      data-gl={ready ? "" : undefined}
      onPointerEnter={(event) => event.pointerType === "mouse" && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="pm-liquid-img" src={src} alt={alt} decoding="async" />
      {nextSrc ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="pm-liquid-img pm-liquid-next" src={nextSrc} alt="" aria-hidden="true" decoding="async" />
      ) : null}
      {enabled && <canvas ref={canvasRef} aria-hidden="true" className="pm-liquid-canvas" data-ready={ready ? "" : undefined} />}
    </div>
  )
}
