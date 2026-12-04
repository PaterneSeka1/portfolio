"use client"

import dynamic from "next/dynamic"
import { useEffect, useState } from "react"

// The dialog (and its styles) loads on first use only: zero cost for visitors
// who never open it.
const CommandPaletteDialog = dynamic(() => import("./CommandPaletteDialog"), { ssr: false })

/** Opens the palette from anywhere (header button, other components). */
export const PALETTE_EVENT = "pm:palette-open"

/**
 * Quick navigation (V3): Ctrl + K / ⌘ + K, or the header button. Pages,
 * published projects and a few actions, filtered as you type; opening an
 * entry plays the site's route transition.
 */
export default function CommandPalette(props) {
  const [open, setOpen] = useState(false)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    const show = () => {
      setLoaded(true)
      setOpen(true)
    }
    const onKeyDown = (event) => {
      if (event.key?.toLowerCase() !== "k" || !(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return
      event.preventDefault()
      setLoaded(true)
      setOpen((value) => !value)
    }
    window.addEventListener("keydown", onKeyDown)
    window.addEventListener(PALETTE_EVENT, show)
    return () => {
      window.removeEventListener("keydown", onKeyDown)
      window.removeEventListener(PALETTE_EVENT, show)
    }
  }, [])

  if (!loaded) return null
  return <CommandPaletteDialog {...props} open={open} onClose={() => setOpen(false)} />
}
