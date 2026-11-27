import Image from "next/image"
import { Download, Github, Linkedin, MapPin } from "lucide-react"
import HeroShowcase from "./HeroShowcase"
import { Monogram } from "./Logo"
import { ButtonLink, Container } from "./ui"
import IntroSequence from "./motion/transitions/IntroSequence"
import SplitText from "./motion/text/SplitText"
import RotatingText from "./motion/text/RotatingText"
import RollingText from "./motion/text/RollingText"
import MagneticButton from "./motion/interactions/MagneticButton"
import SpotlightCard from "./motion/interactions/SpotlightCard"
import ScrollScene from "./motion/scroll/ScrollScene"
import { localePath } from "../../lib/i18n/config"

const secondaryLink =
  "group inline-flex min-h-11 items-center gap-2 rounded-control px-2.5 text-sm font-medium text-white/70 transition-surface hover:bg-white/[0.06] hover:text-white"

/** "Paterne SEKA" → ["Paterne", "SEKA"]; longer names keep the first word on line 1. */
function nameLines(name = "") {
  const [first, ...rest] = name.trim().split(/\s+/)
  return rest.length ? [first, rest.join(" ")] : [first]
}

/**
 * Hero choreography (see docs/motion/MOTION_SYSTEM.md §4), all CSS, server-rendered:
 * intro curtain (first visit) → name letters rise (32 ms/letter) → portrait mask →
 * role → building line → promise → magnetic CTAs → links → product stage on scroll.
 * Every delay starts after var(--intro-offset) (0 on repeat visits).
 * While the hero scrolls out, the two name lines drift apart (R2) via --progress.
 */
export default function Hero({ locale, profile, dict, showcase }) {
  const { hero } = dict
  const lines = nameLines(profile.name)
  const longest = Math.max(...lines.map((line) => line.length), 4)

  return (
    <section aria-labelledby="hero-title" className="hero relative isolate border-b border-line">
      <IntroSequence mark={<Monogram className="pm-intro-mark" />} />

      <ScrollScene mode="exit" className="hero-scene relative">
        <SpotlightCard
          className="relative overflow-hidden"
          size={720}
          color="rgb(37 99 235 / 0.14)"
          borderColor="transparent"
        >
          {/* Background: blueprint grid fading out, PS watermark drifting with the scroll. */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div className="hero-grid absolute inset-0 bg-grid [mask-image:radial-gradient(75%_65%_at_60%_35%,black,transparent)]" />
            <Monogram className="hero-watermark absolute top-[8%] -right-[6%] hidden h-[115%] text-white/[0.025] lg:block" />
            <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />
          </div>

          <Container className="relative flex min-h-[calc(100svh-4rem)] flex-col pt-6 pb-10 sm:pt-8 lg:pb-12">
            {/* Meta row: availability + location. */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              {profile.available && profile.availabilityLabel ? (
                <p className="hero-in inline-flex items-center gap-3 rounded-full border border-white/10 bg-white/[0.04] py-1 pr-3.5 pl-1 text-xs font-medium text-white/80 sm:text-sm" style={{ "--d": "700ms" }}>
                  {profile.heroPhoto ? (
                    <span className="relative h-7 w-7 shrink-0 overflow-hidden rounded-full ring-1 ring-white/15">
                      <Image src={profile.heroPhoto} alt="" fill sizes="28px" className="object-cover object-top" />
                    </span>
                  ) : null}
                  <span className="relative flex h-2 w-2" aria-hidden="true">
                    <span className="absolute inline-flex h-full w-full rounded-full bg-success opacity-50 motion-safe:animate-ping motion-safe:[animation-iteration-count:3]" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-success" />
                  </span>
                  {profile.availabilityLabel}
                </p>
              ) : (
                <span />
              )}
              {profile.location && (
                <p className="hero-in hidden items-center gap-2 text-xs font-medium tracking-[0.16em] text-white/50 uppercase sm:inline-flex" style={{ "--d": "760ms" }}>
                  <MapPin size={14} aria-hidden="true" />
                  {profile.location}
                </p>
              )}
            </div>

            {/* Name + portrait: the typographic stage. */}
            <div className="relative mt-8 sm:mt-10 lg:mt-12">
              {profile.heroPhoto && (
                <div className="hero-portrait absolute top-[47%] right-[2%] z-20 hidden w-[clamp(9rem,17vw,15.5rem)] md:block" aria-hidden="true">
                  <div className="hero-portrait-frame relative aspect-[4/5] overflow-hidden rounded-[1.25rem] bg-white shadow-window">
                    <Image
                      src={profile.heroPhoto}
                      alt=""
                      fill
                      priority
                      sizes="(max-width: 1024px) 19vw, 272px"
                      className="hero-portrait-img object-cover object-top"
                    />
                  </div>
                </div>
              )}

              <h1 id="hero-title" className="relative z-10 font-heading text-white">
                <SplitText
                  lines={lines}
                  by="chars"
                  trigger="load"
                  duration={1200}
                  stagger={34}
                  from="45%"
                  className="hero-name block font-extrabold tracking-[-0.045em] uppercase"
                  lineClassName="hero-name-line"
                  style={{ "--name-chars": longest, "--split-delay": "calc(var(--intro-offset) + 40ms)" }}
                />
                <span className="hero-text mt-5 block max-w-xl text-xl font-semibold tracking-tight text-accent-light sm:text-2xl lg:mt-6 lg:text-[1.75rem]" style={{ "--d": "520ms" }}>
                  {profile.title}
                  {profile.tagline ? <span className="block text-white/85">{profile.tagline}</span> : null}
                </span>
              </h1>
            </div>

            <div className="mt-6 grid gap-8 lg:mt-auto lg:grid-cols-12 lg:items-end lg:gap-10 lg:pt-10">
              <div className="lg:col-span-6">
                <p className="hero-text font-heading text-lg font-semibold text-white sm:text-xl" style={{ "--d": "640ms" }}>
                  {hero.buildPrefix}{" "}
                  <RotatingText items={hero.focus} srLabel="" className="text-accent-light" />
                </p>
                <p className="hero-text mt-4 max-w-xl text-base leading-relaxed text-pretty text-white/70 sm:text-lg" style={{ "--d": "720ms" }}>
                  {profile.promise}
                </p>
              </div>

              <div className="lg:col-span-6 lg:justify-self-end">
                <div className="hero-in flex flex-col gap-3 xs:flex-row" style={{ "--d": "820ms" }}>
                  <MagneticButton>
                    <ButtonLink href={localePath(locale, "/work")} arrow className="w-full xs:w-auto">
                      <span data-magnetic-inner="">{hero.ctaWork}</span>
                    </ButtonLink>
                  </MagneticButton>
                  <MagneticButton strength={0.22}>
                    <ButtonLink
                      href={localePath(locale, "/contact")}
                      variant="secondary"
                      className="w-full xs:w-auto"
                      data-track="contact_click"
                      data-track-from="hero"
                    >
                      <span data-magnetic-inner="">{hero.ctaContact}</span>
                    </ButtonLink>
                  </MagneticButton>
                </div>

                <div className="mt-5 border-t border-line pt-3">
                  <p className="sr-only">{hero.linksLabel}</p>
                  {/* Negative margin: link hit areas extend beyond the text column edge. */}
                  <div className="-mx-2.5 flex flex-wrap items-center gap-x-1 lg:justify-end">
                    {profile.github && (
                      <a href={profile.github} target="_blank" rel="noopener noreferrer" data-track="github_click" data-track-from="hero" className={`hero-in ${secondaryLink}`} style={{ "--d": "900ms" }}>
                        <Github size={17} aria-hidden="true" />
                        <RollingText>GitHub</RollingText>
                        <span className="sr-only">{dict.a11y.newTab}</span>
                      </a>
                    )}
                    {profile.linkedin && (
                      <a href={profile.linkedin} target="_blank" rel="noopener noreferrer" data-track="linkedin_click" data-track-from="hero" className={`hero-in ${secondaryLink}`} style={{ "--d": "960ms" }}>
                        <Linkedin size={17} aria-hidden="true" />
                        <RollingText>LinkedIn</RollingText>
                        <span className="sr-only">{dict.a11y.newTab}</span>
                      </a>
                    )}
                    {profile.cvUrl && (
                      <a href={profile.cvUrl} download data-track="cv_download" data-track-from="hero" className={`hero-in ${secondaryLink}`} style={{ "--d": "1020ms" }}>
                        <Download size={17} aria-hidden="true" className="transition-surface group-hover:translate-y-px" />
                        <RollingText>{hero.resume}</RollingText>
                      </a>
                    )}
                    {profile.location && (
                      <span className="hero-in inline-flex min-h-11 items-center gap-2 px-2.5 text-sm text-white/50 sm:hidden" style={{ "--d": "1080ms" }}>
                        <MapPin size={16} aria-hidden="true" />
                        {profile.location}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Scroll hint: a line that keeps drawing downwards (stops off-screen). */}
            <a
              href="#hero-stage"
              className="hero-in group mt-8 hidden items-center gap-3 self-start text-xs font-semibold tracking-[0.2em] text-white/45 uppercase transition-surface hover:text-white lg:inline-flex"
              style={{ "--d": "1200ms" }}
            >
              <span aria-hidden="true" className="hero-scroll-line relative block h-10 w-px overflow-hidden bg-white/15" data-ambient="" />
              {hero.scrollHint}
            </a>
          </Container>
        </SpotlightCard>
      </ScrollScene>

      <div id="hero-stage" className="relative overflow-x-clip pb-16 sm:pb-24">
        <Container>
          <HeroShowcase projects={showcase} labels={hero.showcase} />
        </Container>
      </div>
    </section>
  )
}
