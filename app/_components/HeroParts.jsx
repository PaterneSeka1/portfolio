import Image from "next/image"
import { Download, Github, Linkedin, MapPin } from "lucide-react"
import { ButtonLink } from "@/shared/ui/primitives"
import RollingText from "@/shared/motion/text/RollingText"
import MagneticButton from "@/shared/motion/interactions/MagneticButton"
import { localePath } from "@/shared/i18n/config"
import { remoteImageProps } from "@/features/media/domain/media-url"

/**
 * Pieces of the home hero shared by the classic hero and the seasonal
 * editions: same texts, links, CTAs, tracking attributes and semantics.
 * `animated` adds the classic load choreography (.hero-in, delays); the
 * editions render them static so nothing is withheld at first paint.
 */

const secondaryLink =
  "hero-link group inline-flex min-h-11 items-center gap-2 rounded-control px-2.5 text-sm font-medium text-white/70 transition-surface hover:bg-white/6 hover:text-white"

/** "Paterne SEKA" → ["Paterne", "SEKA"]; longer names keep the first word on line 1. */
export function nameLines(name = "") {
  const [first, ...rest] = name.trim().split(/\s+/)
  return rest.length ? [first, rest.join(" ")] : [first]
}

const delay = (animated, value) => (animated ? { style: { "--d": value } } : {})
const enter = (animated) => (animated ? "hero-in " : "")

/** Availability pill with the small portrait (shown only when the profile is available). */
export function HeroAvailability({ profile, animated = true, className = "" }) {
  if (!profile.available || !profile.availabilityLabel) return null
  return (
    <p
      className={`${enter(animated)}hero-availability inline-flex items-center gap-3 rounded-full border border-white/10 bg-white/4 py-1 pr-3.5 pl-1 text-xs font-medium text-white/80 sm:text-sm ${className}`}
      {...delay(animated, "700ms")}
    >
      {profile.heroPhoto ? (
        <span className="relative h-7 w-7 shrink-0 overflow-hidden rounded-full ring-1 ring-white/15">
          <Image src={profile.heroPhoto} {...remoteImageProps(profile.heroPhoto)} alt="" fill sizes="28px" className="object-cover object-top" />
        </span>
      ) : null}
      <span className="relative flex h-2 w-2" aria-hidden="true">
        <span className="absolute inline-flex h-full w-full rounded-full bg-success opacity-50 motion-safe:animate-ping motion-safe:[animation-iteration-count:3]" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-success" />
      </span>
      {profile.availabilityLabel}
    </p>
  )
}

/** The two main calls to action: "Voir mes réalisations" and "Me contacter". */
export function HeroActions({ locale, hero, animated = true, className = "" }) {
  return (
    <div className={`${enter(animated)}hero-actions flex flex-col gap-3 xs:flex-row ${className}`} {...delay(animated, "820ms")}>
      <MagneticButton>
        <ButtonLink href={localePath(locale, "/work")} arrow className="w-full xs:w-auto">
          <span data-magnetic-inner="">{hero.ctaWork}</span>
        </ButtonLink>
      </MagneticButton>
      <MagneticButton strength={0.22}>
        <ButtonLink href={localePath(locale, "/contact")} variant="secondary" className="hero-cta-secondary w-full xs:w-auto" data-track="contact_click" data-track-from="hero">
          <span data-magnetic-inner="">{hero.ctaContact}</span>
        </ButtonLink>
      </MagneticButton>
    </div>
  )
}

/** GitHub, LinkedIn, CV (and the location on phones). */
export function HeroLinks({ profile, hero, dict, animated = true, className = "", listClassName = "", showLocation = true }) {
  return (
    <div className={className}>
      <p className="sr-only">{hero.linksLabel}</p>
      {/* Negative margin: link hit areas extend beyond the text column edge. */}
      <div className={`hero-links -mx-2.5 flex flex-wrap items-center gap-x-1 ${listClassName}`}>
        {profile.github && (
          <a href={profile.github} target="_blank" rel="noopener noreferrer" data-track="github_click" data-track-from="hero" className={`${enter(animated)}${secondaryLink}`} {...delay(animated, "900ms")}>
            <Github size={17} aria-hidden="true" />
            <RollingText>GitHub</RollingText>
            <span className="sr-only">{dict.a11y.newTab}</span>
          </a>
        )}
        {profile.linkedin && (
          <a href={profile.linkedin} target="_blank" rel="noopener noreferrer" data-track="linkedin_click" data-track-from="hero" className={`${enter(animated)}${secondaryLink}`} {...delay(animated, "960ms")}>
            <Linkedin size={17} aria-hidden="true" />
            <RollingText>LinkedIn</RollingText>
            <span className="sr-only">{dict.a11y.newTab}</span>
          </a>
        )}
        {profile.cvUrl && (
          <a href={profile.cvUrl} download data-track="cv_download" data-track-from="hero" className={`${enter(animated)}${secondaryLink}`} {...delay(animated, "1020ms")}>
            <Download size={17} aria-hidden="true" className="transition-surface group-hover:translate-y-px" />
            <RollingText>{hero.resume}</RollingText>
          </a>
        )}
        {showLocation && profile.location && (
          <span className={`${enter(animated)}hero-location inline-flex min-h-11 items-center gap-2 px-2.5 text-sm text-white/50 sm:hidden`} {...delay(animated, "1080ms")}>
            <MapPin size={16} aria-hidden="true" />
            {profile.location}
          </span>
        )}
      </div>
    </div>
  )
}
