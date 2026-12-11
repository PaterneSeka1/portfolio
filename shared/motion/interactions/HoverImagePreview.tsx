"use client"

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react"
import { createFollowLoop } from "../core/motion.loop.ts"

/**
 * Floating image preview following the pointer over list rows (editorial
 * project lists). Rows declare their image with `data-preview="<url>"`;
 * rows without it show nothing. Decorative only (aria-hidden, empty alt):
 * every information stays in the row, so touch and keyboard users lose
 * nothing. Fine pointers + motion allowed only.
 *
 * Props: children (the list), width (px, default 320), follow (0…1, default 0.16), className.
 */
export default function HoverImagePreview({
  children,
  width = 320,
  follow = 0.16,
  className = "",
}: {
  children: ReactNode
  width?: number
  follow?: number
  className?: string
}) {
  const rootRef = useRef<HTMLDivElement>(null)
  const previewRef = useRef<HTMLDivElement>(null)
  const imageRef = useRef<HTMLImageElement>(null)

  useEffect(() => {
    const root = rootRef.current
    const preview = previewRef.current
    const image = imageRef.current
    if (!root || !preview || !image) return
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)")
    const target = { x: 0, y: 0 }
    const current = { x: 0, y: 0 }
    const loop = createFollowLoop(() => {
      current.x += (target.x - current.x) * follow
      current.y += (target.y - current.y) * follow
      preview.style.transform = `translate3d(${current.x}px, ${current.y}px, 0)`
      return Math.abs(target.x - current.x) > 0.2 || Math.abs(target.y - current.y) > 0.2
    })
    const hide = () => preview.removeAttribute("data-visible")

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || !fine.matches || !document.documentElement.hasAttribute("data-motion-active")) return hide()
      const row = (event.target as Element | null)?.closest<HTMLElement>("[data-preview]")
      const url = row?.dataset.preview
      if (!url) return hide()
      if (image.getAttribute("src") !== url) image.setAttribute("src", url)
      target.x = event.clientX + 24
      target.y = event.clientY - (width * 10) / 16 / 2
      if (!preview.hasAttribute("data-visible")) {
        current.x = target.x
        current.y = target.y
        preview.setAttribute("data-visible", "")
      }
      loop.start()
    }
    root.addEventListener("pointermove", onMove, { passive: true })
    root.addEventListener("pointerleave", hide)
    window.addEventListener("scroll", hide, { passive: true })
    return () => {
      loop.stop()
      root.removeEventListener("pointermove", onMove)
      root.removeEventListener("pointerleave", hide)
      window.removeEventListener("scroll", hide)
    }
  }, [follow, width])

  return (
    <div ref={rootRef} className={className}>
      {children}
      <div ref={previewRef} className="pm-preview" aria-hidden="true" style={{ "--preview-width": `${width}px` } as CSSProperties}>
        {/* eslint-disable-next-line @next/next/no-img-element -- decorative, src set on hover */}
        <img ref={imageRef} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "0.75rem" }} />
      </div>
    </div>
  )
}
