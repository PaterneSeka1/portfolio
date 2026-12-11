"use client"

/**
 * Desktop / mobile preview of a theme presentation, contained in the admin
 * page (decors use absolute positioning inside the frame). Same components
 * as the public site; nothing here changes the public configuration.
 */
import { Monogram } from "../../../_components/Logo"
import EventLayer from "../../../../features/appearance/components/EventLayer"

const LABELS = { hide: "", show: "", dismiss: "" }

export default function AppearancePreview({ view, device = "desktop", locale = "fr" }) {
  const mobile = device === "mobile"
  const event = view.theme !== "normal"
  return (
    <figure className="min-w-0">
      <div
        className={`relative overflow-hidden rounded-xl border border-gray-300 bg-[#09131e] text-white shadow-sm ${mobile ? "mx-auto h-[420px] w-[230px]" : "h-[420px] w-full"}`}
        style={event ? { "--color-accent": view.colors.accent, "--color-accent-light": view.colors.accentLight } : undefined}
        data-event-badge={event && view.badge !== "none" ? view.badge : undefined}
        data-event-pattern={event && view.pattern ? view.pattern : undefined}
      >
        <div className="relative z-10 flex h-12 items-center justify-between border-b border-white/10 px-4">
          <span className="flex items-center gap-2">
            <span className="relative inline-flex">
              <Monogram className="h-6 w-6 text-[var(--color-accent)]" />
              <span className="event-badge" aria-hidden="true" style={{ left: 17, top: -4, width: 11, height: 11 }} />
            </span>
            <span className="font-heading text-xs font-bold">Paterne SEKA</span>
          </span>
          {!mobile && <span className="text-[10px] text-white/60">{locale === "en" ? "Work · About · Contact" : "Réalisations · Parcours · Contact"}</span>}
        </div>
        <div className="relative">
          <EventLayer view={view} labels={LABELS} contained />
        </div>
        <div className="relative z-10 px-5 pt-8">
          <p className="text-[10px] uppercase tracking-[0.2em] text-[var(--color-accent-light)]">{locale === "en" ? "Full-stack developer" : "Développeur full-stack"}</p>
          <p className={`mt-2 font-heading font-bold leading-tight ${mobile ? "text-xl" : "text-3xl"}`}>
            {locale === "en" ? "Reliable products, from idea to production." : "Des produits fiables, de l'idée à la production."}
          </p>
          <span className="mt-5 inline-flex rounded-full bg-[var(--color-accent)] px-4 py-2 text-xs font-semibold">{locale === "en" ? "Let's talk" : "Discutons-en"}</span>
        </div>
      </div>
      <figcaption className="mt-2 text-center text-xs text-navy/60">{mobile ? "Mobile" : "Bureau"}</figcaption>
    </figure>
  )
}
