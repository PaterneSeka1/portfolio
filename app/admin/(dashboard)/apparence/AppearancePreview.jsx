"use client"

/**
 * Desktop / mobile preview of a theme presentation in the admin page.
 *
 * Seasonal editions: the public components themselves (EditionHero,
 * EditionFeatured) with the real profile and projects, laid out at a real
 * viewport width (1440 or 390 px) and scaled down into the frame. Their
 * layout uses container queries, so the composition is the one a visitor
 * gets at that width. The frame is inert (no navigation, no focus) and
 * nothing here changes the public configuration or the visitor preferences.
 *
 * Themes without an edition (normal, Saint-Valentin, personnalisé): the
 * schematic preview of palette, badge and banner.
 */
import { useLayoutEffect, useRef, useState } from "react"
import { Monogram } from "../../../_components/Logo"
import EditionHero from "../../../_components/editions/EditionHero"
import EditionFeatured from "../../../_components/editions/EditionFeatured"
import EventLayer from "../../../../features/appearance/components/EventLayer"

const LABELS = { hide: "", show: "", dismiss: "", classic: "", restore: "", group: "" }
const VIEWPORTS = { desktop: { width: 1440, height: 900 }, mobile: { width: 390, height: 844 } }

function useScale(width) {
  const ref = useRef(null)
  const [scale, setScale] = useState(0)
  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    const update = () => setScale(element.clientWidth / width)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => observer.disconnect()
  }, [width])
  return [ref, scale]
}

function themeAttributes(view) {
  const event = view.theme !== "normal"
  return {
    style: event
      ? {
          "--color-accent": view.colors.accent,
          "--color-accent-light": view.colors.accentLight,
          ...(view.editionYear ? { "--edition-year": JSON.stringify(String(view.editionYear)) } : {}),
        }
      : undefined,
    "data-event-badge": event && view.badge !== "none" ? view.badge : undefined,
    "data-event-pattern": event && view.pattern ? view.pattern : undefined,
    "data-event-palette": event ? view.palette : undefined,
    "data-edition": view.edition ?? undefined,
  }
}

function PreviewNav({ locale, mobile }) {
  return (
    <div className="relative z-10 flex h-16 items-center justify-between border-b border-white/10 bg-[#09131e] px-6">
      <span className="flex items-center gap-2.5">
        <span className="relative inline-flex">
          <Monogram className="h-8 w-8 text-[var(--color-accent)]" />
          <span className="event-badge" aria-hidden="true" />
        </span>
        <span className="font-heading text-base font-bold">Paterne SEKA</span>
      </span>
      {!mobile && <span className="text-sm text-white/60">{locale === "en" ? "Home · Work · Expertise · About · Contact" : "Accueil · Réalisations · Expertise · À propos · Contact"}</span>}
    </div>
  )
}

function EditionPreview({ view, device, locale, home }) {
  const viewport = VIEWPORTS[device]
  const mobile = device === "mobile"
  const [ref, scale] = useScale(viewport.width)
  const data = home[locale] ?? home.fr
  return (
    <div ref={ref} className={mobile ? "mx-auto w-[260px]" : "w-full"}>
      <div
        className="overflow-y-auto overflow-x-hidden rounded-xl border border-gray-300 bg-[#09131e] shadow-sm"
        style={{ height: Math.round(viewport.height * (scale || 0.4)) }}
        tabIndex={0}
        aria-label={`Aperçu ${mobile ? "mobile" : "bureau"} faisant défiler l'accueil`}
      >
        {scale > 0 && (
          <div
            inert
            {...themeAttributes(view)}
            className="site text-white"
            style={{ ...themeAttributes(view).style, width: viewport.width, zoom: scale, "--ed-min-h": `${viewport.height - 64}px` }}
          >
            <PreviewNav locale={locale} mobile={mobile} />
            <div className="relative">
              <EventLayer view={view} labels={LABELS} contained />
            </div>
            <EditionHero edition={view.edition} year={view.editionYear} locale={locale} profile={data.profile} dict={data.dict} products={data.products} priority={false} />
            <EditionFeatured edition={view.edition} project={data.spotlight} more={data.more} locale={locale} dict={data.dict} />
          </div>
        )}
      </div>
    </div>
  )
}

export default function AppearancePreview({ view, device = "desktop", locale = "fr", home = null }) {
  const mobile = device === "mobile"
  if (view.edition && home?.[locale]?.profile) {
    return (
      <figure className="min-w-0">
        <EditionPreview view={view} device={device} locale={locale} home={home} />
        <figcaption className="mt-2 text-center text-xs text-navy/60">
          {mobile ? "Mobile (390 px)" : "Bureau (1440 px)"} — accueil de l’édition, composants du site public
        </figcaption>
      </figure>
    )
  }
  return (
    <figure className="min-w-0">
      <div
        className={`relative overflow-hidden rounded-xl border border-gray-300 bg-[#09131e] text-white shadow-sm ${mobile ? "mx-auto h-[420px] w-[230px]" : "h-[420px] w-full"}`}
        {...themeAttributes(view)}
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
