"use client"

import Link from "next/link"
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"
import { usePathname } from "next/navigation"
import { ArrowUpRight, Download, Search } from "lucide-react"
import Logo from "./Logo"
import RollingText from "@/shared/motion/text/RollingText"
import { onScrollFrame } from "@/shared/motion/core/motion.loop"
import { PALETTE_EVENT } from "./CommandPalette"
import { localePath, stripLocale } from "@/shared/i18n/config"

const ITEMS = [
  { key: "home", path: "/" },
  { key: "work", path: "/work" },
  { key: "expertise", path: "/expertise" },
  { key: "about", path: "/about" },
  { key: "contact", path: "/contact" },
]

/** Header hides after this scroll depth when going down (R2: 300 px). */
const HIDE_AFTER = 320

function isActive(current, path) {
  if (path === "/") return current === "/"
  return current === path || current.startsWith(`${path}/`)
}

/**
 * Site header.
 * - Desktop: hides on scroll down, comes back on scroll up (R1, R2); a pill
 *   indicator slides to the hovered link and back to the current page; labels
 *   roll on hover (RollingText).
 * - Mobile: fullscreen menu opening as a circle from the toggle (R2), burger
 *   morphing into a cross, links rising one after the other. Escape, tap on an
 *   empty area or a link closes it; focus moves in and back to the toggle; the
 *   page behind is inert and does not scroll.
 * Reduced motion: same states, no movement.
 */
export default function Navbar({ locale, nav, a11y, cvUrl, paletteLabel }) {
  const pathname = usePathname() ?? "/"
  const current = stripLocale(pathname)
  const [open, setOpen] = useState(false)
  const [openedAt, setOpenedAt] = useState(pathname)
  const headerRef = useRef(null)
  const toggleRef = useRef(null)
  const menuRef = useRef(null)
  const listRef = useRef(null)

  // Close the mobile menu after navigation (state reset during render, no effect needed).
  if (open && openedAt !== pathname) {
    setOpen(false)
  }

  // Mobile menu: focus, Escape, inert background, scroll lock.
  useEffect(() => {
    if (!open) return
    const firstLink = menuRef.current?.querySelector("a")
    const focusTimer = window.setTimeout(() => firstLink?.focus(), 60)
    const onKeyDown = (event) => {
      if (event.key !== "Escape") return
      setOpen(false)
      toggleRef.current?.focus()
    }
    const background = [document.getElementById("main"), document.querySelector("footer")].filter(Boolean)
    background.forEach((element) => element.setAttribute("inert", ""))
    const { overflow } = document.documentElement.style
    document.documentElement.style.overflow = "hidden"
    window.addEventListener("keydown", onKeyDown)
    // Audit M2: rotation / resize past the breakpoint hides the menu and its button
    // (lg:hidden); close it so the page is not left inert and locked.
    const desktop = window.matchMedia("(min-width: 1024px)")
    const onBreakpoint = (event) => {
      if (!event.matches) return
      const focusWasInMenu = menuRef.current?.contains(document.activeElement)
      setOpen(false)
      if (focusWasInMenu) headerRef.current?.querySelector("a")?.focus()
    }
    desktop.addEventListener("change", onBreakpoint)
    return () => {
      window.clearTimeout(focusTimer)
      window.removeEventListener("keydown", onKeyDown)
      desktop.removeEventListener("change", onBreakpoint)
      background.forEach((element) => element.removeAttribute("inert"))
      document.documentElement.style.overflow = overflow
    }
  }, [open])

  // Hide on scroll down, show on scroll up; never while focus is inside the header.
  useEffect(() => {
    const header = headerRef.current
    if (!header) return
    let lastY = window.scrollY
    // Cached: reading innerHeight in the scroll loop would force a layout per frame.
    let viewport = window.innerHeight
    const onResize = () => (viewport = window.innerHeight)
    window.addEventListener("resize", onResize, { passive: true })
    const stop = onScrollFrame(() => {
      const y = window.scrollY
      const delta = y - lastY
      const floating = y > viewport * 0.9
      const move = Math.abs(delta) >= 6
      const hide = delta > 0 && y > HIDE_AFTER && !header.contains(document.activeElement)
      if (move) lastY = y
      // Write phase (after every listener has read layout).
      return () => {
        // V2: past the first screen the bar morphs into a floating pill (desktop CSS).
        header.toggleAttribute("data-floating", floating)
        if (move) header.toggleAttribute("data-hidden", hide)
      }
    })
    return () => {
      stop()
      window.removeEventListener("resize", onResize)
    }
  }, [])

  // Two indicators, measured against the list (each link sits in a positioned
  // <li>, so offsetLeft would always be 0):
  // - hover halo: follows the hovered / focused link, fades out on leave;
  // - active line: under the current page's label, slides between pages.
  const moveIndicator = useCallback((target) => {
    const list = listRef.current
    if (!list) return
    const listRect = list.getBoundingClientRect()
    if (target) {
      const rect = target.getBoundingClientRect()
      list.style.setProperty("--hov-x", `${rect.left - listRect.left}px`)
      list.style.setProperty("--hov-w", `${rect.width}px`)
      list.style.setProperty("--hov-o", "1")
      return
    }
    list.style.setProperty("--hov-o", "0")
    const label = list.querySelector('[aria-current="page"] .pm-roll')
    if (!label) {
      list.style.setProperty("--act-o", "0")
      return
    }
    const rect = label.getBoundingClientRect()
    list.style.setProperty("--act-x", `${rect.left - listRect.left}px`)
    list.style.setProperty("--act-w", `${rect.width}px`)
    list.style.setProperty("--act-o", "1")
  }, [])

  useLayoutEffect(() => {
    moveIndicator()
  }, [current, moveIndicator])

  useEffect(() => {
    const onResize = () => moveIndicator()
    window.addEventListener("resize", onResize)
    document.fonts?.ready.then(onResize)
    return () => window.removeEventListener("resize", onResize)
  }, [moveIndicator])

  const otherLocale = locale === "fr" ? "en" : "fr"
  const switchHref = localePath(otherLocale, current)

  const toggle = () => {
    setOpenedAt(pathname)
    const rect = toggleRef.current?.getBoundingClientRect()
    if (rect && menuRef.current) {
      menuRef.current.style.setProperty("--menu-x", `${rect.left + rect.width / 2}px`)
      menuRef.current.style.setProperty("--menu-y", `${rect.top + rect.height / 2}px`)
    }
    setOpen((value) => !value)
  }

  return (
    <>
      <header
        ref={headerRef}
        data-menu-open={open ? "" : undefined}
        className="site-header fixed inset-x-0 top-0 z-50 border-b backdrop-blur-md"
      >
        <nav
          aria-label={a11y.mainNav}
          className="mx-auto flex h-16 max-w-page items-center justify-between gap-4 px-4 sm:px-6"
        >
          <Link
            href={localePath(locale, "/")}
            className="group flex min-h-11 items-center gap-3 rounded-lg"
            aria-label={`Paterne SEKA — ${nav.home}`}
          >
            <span className="relative inline-flex">
              <Logo className="nav-logo h-9 w-9" />
              {/* Event badge (decorative, shown by html[data-event-badge]). */}
              <span className="event-badge" aria-hidden="true" />
            </span>
            <span className="font-heading text-[15px] font-bold tracking-tight text-white">Paterne SEKA</span>
          </Link>

          <ul
            ref={listRef}
            className="nav-list relative hidden items-center gap-1 lg:flex"
            onPointerLeave={() => moveIndicator()}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) moveIndicator()
            }}
          >
            <span aria-hidden="true" className="nav-hover" />
            <span aria-hidden="true" className="nav-active" />
            {ITEMS.map((item) => {
              const active = isActive(current, item.path)
              return (
                <li key={item.key} className="relative">
                  <Link
                    href={localePath(locale, item.path)}
                    aria-current={active ? "page" : undefined}
                    onPointerEnter={(event) => moveIndicator(event.currentTarget)}
                    onFocus={(event) => moveIndicator(event.currentTarget)}
                    className={`relative inline-flex min-h-10 items-center rounded-full px-3.5 text-sm font-medium transition-surface ${
                      active ? "text-white" : "text-white/60 hover:text-white"
                    }`}
                  >
                    <RollingText>{nav[item.key]}</RollingText>
                  </Link>
                </li>
              )
            })}
          </ul>

          <div className="hidden items-center gap-2 lg:flex">
            {paletteLabel && (
              <button
                type="button"
                onClick={() => window.dispatchEvent(new Event(PALETTE_EVENT))}
                aria-keyshortcuts="Control+K Meta+K"
                title={`${paletteLabel} (Ctrl K / ⌘ K)`}
                className="group inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-white/55 transition-surface hover:bg-white/5 hover:text-white"
              >
                {/* Name from content (no aria-label): the visible shortcut stays decorative (WCAG 2.5.3). */}
                <span className="sr-only">{paletteLabel}</span>
                <Search size={15} aria-hidden="true" className="transition-transform duration-200 group-hover:scale-110" />
                <kbd aria-hidden="true" className="font-sans text-[11px] font-semibold tracking-wider">
                  Ctrl K
                </kbd>
              </button>
            )}
            <Link
              href={switchHref}
              hrefLang={otherLocale}
              lang={otherLocale}
              className="inline-flex min-h-10 items-center rounded-full px-3 text-xs font-semibold tracking-wider text-white/65 transition-surface hover:bg-white/5 hover:text-white"
              title={nav.switchLanguage}
            >
              <span aria-hidden="true">{nav.switchLanguageShort}</span>
              <span className="sr-only">{nav.switchLanguage}</span>
            </Link>
            {cvUrl && (
              <a
                href={cvUrl}
                download
                data-track="cv_download"
                data-track-from="header"
                className="group inline-flex min-h-10 items-center gap-2 rounded-control border border-white/15 px-3.5 text-sm font-medium text-white transition-surface hover:border-white/30 hover:bg-white/6"
              >
                <Download size={15} aria-hidden="true" className="transition-surface group-hover:translate-y-px" />
                <RollingText>{nav.resume}</RollingText>
              </a>
            )}
          </div>

          <button
            ref={toggleRef}
            type="button"
            onClick={toggle}
            className="-mr-2 inline-flex h-11 w-11 items-center justify-center rounded-lg text-white transition-surface hover:bg-white/6 lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? a11y.closeMenu : a11y.openMenu}
          >
            <span className="pm-burger" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
          </button>
        </nav>
      </header>

      {/* Outside <header>: its backdrop-filter would become the containing block of this fixed panel. */}
      <nav
        id="mobile-menu"
        ref={menuRef}
        data-open={open ? "" : undefined}
        aria-label={a11y.mainNav}
        onClick={(event) => {
          if (event.target !== event.currentTarget) return
          setOpen(false)
          toggleRef.current?.focus()
        }}
        className="pm-menu fixed inset-0 z-40 flex flex-col overflow-y-auto bg-[linear-gradient(160deg,#0f1f30_0%,#09131e_55%,#0b2350_100%)] px-5 pt-24 pb-8 lg:hidden"
      >
        <ul className="flex flex-col">
          {ITEMS.map((item, index) => {
            const active = isActive(current, item.path)
            return (
              <li key={item.key} className="overflow-clip border-b border-white/[0.07]">
                <Link
                  href={localePath(locale, item.path)}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setOpen(false)}
                  data-menu-item=""
                  style={{ "--i": index }}
                  className={`flex min-h-16 items-baseline gap-4 py-3 font-heading text-[2.15rem] leading-none font-bold tracking-tight xs:text-[2.6rem] ${
                    active ? "text-white" : "text-white/55"
                  }`}
                >
                  <span aria-hidden="true" className="w-7 font-sans text-xs font-semibold tracking-widest text-accent-light">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  {nav[item.key]}
                  {active && <span aria-hidden="true" className="ml-auto h-2 w-2 self-center rounded-full bg-accent-light" />}
                </Link>
              </li>
            )
          })}
        </ul>
        <div className="mt-auto flex flex-col gap-3 pt-10 xs:flex-row" data-menu-item="" style={{ "--i": ITEMS.length }}>
          {cvUrl && (
            <a
              href={cvUrl}
              download
              data-track="cv_download"
              data-track-from="mobile_menu"
              className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-control bg-accent px-4 text-sm font-semibold text-white"
            >
              <Download size={16} aria-hidden="true" />
              {nav.downloadResume}
            </a>
          )}
          <Link
            href={switchHref}
            hrefLang={otherLocale}
            lang={otherLocale}
            onClick={() => setOpen(false)}
            className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-control border border-white/15 px-4 text-sm font-medium text-white"
          >
            {nav.switchLanguage}
            <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </nav>
    </>
  )
}
