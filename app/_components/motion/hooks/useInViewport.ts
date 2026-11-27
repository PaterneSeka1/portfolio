"use client"

import { useEffect, useState, type RefObject } from "react"

/**
 * Whether an element is (near) the viewport. Used to start / pause
 * animations that should not run off-screen.
 */
export function useInViewport(ref: RefObject<Element | null>, { rootMargin = "0px", once = false } = {}) {
  const [inView, setInView] = useState(false)
  useEffect(() => {
    const element = ref.current
    // Without IntersectionObserver (very old browsers) animations simply never start.
    if (!element || !("IntersectionObserver" in window)) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting)
        if (entry.isIntersecting && once) observer.disconnect()
      },
      { rootMargin },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref, rootMargin, once])
  return inView
}
