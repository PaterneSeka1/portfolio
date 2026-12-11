"use client"

import { useEffect, useRef } from "react"
import { createFollowLoop } from "../core/motion.loop.ts"

const FINE = "(hover: hover) and (pointer: fine)"

/**
 * Perspective stage driven by the pointer. Writes --tilt-x / --tilt-y (-1…1)
 * on the scene, smoothed every frame (inertia), without any React render.
 * Children use `.tilt-layer` + `--depth` (px) for parallax layers.
 *
 * Props (all optional):
 * - intensity  0…1 overall strength (default 1, multiplied by the profile --pm-pointer)
 * - maxRotateX / maxRotateY  degrees at the edges (default 3 / 4)
 * - perspective  px (default 1600)
 * - inertia  0…1 follow factor per frame, lower = smoother (default 0.12)
 * - minWidth  px under which the effect is off (default 1024; 0 = always)
 * - resetOnLeave  return to rest when the pointer leaves (default true)
 * - as, className
 * Disabled on touch / coarse pointers and when motion is not allowed.
 */
export default function PointerTilt({
  children,
  className = "",
  intensity = 1,
  maxRotateX = 3,
  maxRotateY = 4,
  perspective = 1600,
  inertia = 0.12,
  minWidth = 1024,
  resetOnLeave = true,
  as: Tag = "div",
}) {
  const stageRef = useRef(null)
  const sceneRef = useRef(null)

  useEffect(() => {
    const stage = stageRef.current
    const scene = sceneRef.current
    if (!stage || !scene) return

    const query = window.matchMedia(`${FINE}${minWidth ? ` and (min-width: ${minWidth}px)` : ""}`)
    const target = { x: 0, y: 0 }
    const current = { x: 0, y: 0 }

    const loop = createFollowLoop(() => {
      current.x += (target.x - current.x) * inertia
      current.y += (target.y - current.y) * inertia
      scene.style.setProperty("--tilt-x", current.x.toFixed(4))
      scene.style.setProperty("--tilt-y", current.y.toFixed(4))
      const moving = Math.abs(target.x - current.x) > 0.001 || Math.abs(target.y - current.y) > 0.001
      if (!moving) scene.removeAttribute("data-tracking")
      return moving
    })

    const active = () => query.matches && document.documentElement.hasAttribute("data-motion-active")

    const onMove = (event) => {
      if (!active()) return
      const rect = stage.getBoundingClientRect()
      target.x = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1)) * intensity
      target.y = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height) * 2 - 1)) * intensity
      scene.setAttribute("data-tracking", "")
      loop.start()
    }
    const onLeave = () => {
      if (!resetOnLeave) return
      target.x = 0
      target.y = 0
      loop.start()
    }

    stage.addEventListener("pointermove", onMove, { passive: true })
    stage.addEventListener("pointerleave", onLeave)
    query.addEventListener("change", onLeave)
    return () => {
      loop.stop()
      stage.removeEventListener("pointermove", onMove)
      stage.removeEventListener("pointerleave", onLeave)
      query.removeEventListener("change", onLeave)
    }
  }, [intensity, inertia, minWidth, resetOnLeave])

  return (
    <Tag ref={stageRef} className={`tilt-stage ${className}`} style={{ "--tilt-perspective": `${perspective}px` }}>
      <div
        ref={sceneRef}
        className="tilt-scene"
        style={{ "--tilt-max-x": `${maxRotateX}deg`, "--tilt-max-y": `${maxRotateY}deg` }}
      >
        {children}
      </div>
    </Tag>
  )
}
