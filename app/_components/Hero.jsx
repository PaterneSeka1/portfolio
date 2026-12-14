import Image from "next/image"
import { Download, Github, Linkedin, MapPin } from "lucide-react"
import HeroShowcase from "./HeroShowcase"
import { Monogram } from "./Logo"
import { ButtonLink, Container } from "@/shared/ui/primitives"
import IntroSequence from "@/shared/motion/transitions/IntroSequence"
import SplitText from "@/shared/motion/text/SplitText"
import RotatingText from "@/shared/motion/text/RotatingText"
import RollingText from "@/shared/motion/text/RollingText"
import MagneticButton from "@/shared/motion/interactions/MagneticButton"
import SpotlightCard from "@/shared/motion/interactions/SpotlightCard"
import ScrollScene from "@/shared/motion/scroll/ScrollScene"
import ScrollSequence from "@/shared/motion/scenes/ScrollSequence"
import ShaderBackground from "@/shared/motion/backgrounds/ShaderBackground"
import { seq } from "@/shared/motion/scenes/sequence"
import { localePath } from "@/shared/i18n/config"
import { remoteImageProps } from "@/features/media/domain/media-url"

const secondaryLink =
  "group inline-flex min-h-11 items-center gap-2 rounded-control px-2.5 text-sm font-medium text-white/70 transition-surface hover:bg-white/6 hover:text-white"

/** "Paterne SEKA" → ["Paterne", "SEKA"]; longer names keep the first word on line 1. */
function nameLines(name = "") {
  const [first, ...rest] = name.trim().split(/\s+/)
  return rest.length ? [first, rest.join(" ")] : [first]
}

/**
 * Hero choreography (docs/motion/V2_SCENE_CATALOG.md, scene "Hero").
 * Load (CSS, server-rendered): intro curtain (first visit) → name letters rise →
 * portrait mask → role → promise → magnetic CTAs → links. Every delay starts
 * after var(--intro-offset) (0 on repeat visits).
 *
 * V2 — pinned scene (wide screens, <html data-pin>), scrubbed by the scroll in
 * both directions through <ScrollSequence> (GSAP timeline described below with
 * seq()):
 *   0.00 identity      name, portrait, role, promise, CTAs, living shader background
 *   0.00–0.45 decompose  the name lines split apart, letters scatter, the portrait
 *                        leaves, secondary texts recede
 *   0.15–0.55 perspective the product stage rises from a tilted plane, layers in depth
 *   0.55–0.85 immersion  the main window grows to centre stage, the others move aside
 *   0.85–1.00 transition the stage zooms through and hands over to the projects
 * Phones / tablets / lightweight tier: no pin — the V1 drift (--progress of
 * the ScrollScene) and the stage below the identity, straightening on scroll.
 * Reduced motion: everything static and visible.
 */
export default function Hero({ locale, profile, dict, showcase }) {
  const { hero } = dict
  const lines = nameLines(profile.name)
  const longest = Math.max(...lines.map((line) => line.length), 4)

  return (
    <section aria-labelledby="hero-title" data-tone="deep" className="hero relative isolate border-b border-line">
      <IntroSequence variant="layers" layers={2} mark={<Monogram className="pm-intro-mark" />} />

      <ScrollSequence length={150} className="hero-seq" stickyClassName="hero-sticky">
      <ShaderBackground className="hero-shader" fallbackClassName="hero-shader-fallback" colors={["#060d16", "#0e2754", "#5b8fe0"]} intensity={0.8} />
      <ScrollScene mode="exit" className="hero-scene relative">
        <SpotlightCard
          className="relative overflow-hidden"
          size={720}
          color="rgb(37 99 235 / 0.14)"
          borderColor="transparent"
        >
          {/* Background: blueprint grid fading out, PS watermark drifting with the scroll. */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div className="hero-grid absolute inset-0 bg-grid mask-[radial-gradient(75%_65%_at_60%_35%,black,transparent)]" />
            <Monogram className="hero-watermark absolute top-[8%] -right-[6%] hidden h-[115%] text-white/2.5 lg:block" />
            <div className="absolute inset-x-0 bottom-0 h-px bg-linear-to-r from-transparent via-white/10 to-transparent" />
          </div>

          <Container className="relative flex min-h-[calc(100svh-4rem)] flex-col pt-6 pb-10 sm:pt-8 lg:pb-12">
            {/* Meta row: availability + location. */}
            <div className="flex flex-wrap items-center justify-between gap-3" {...seq({ at: 0, dur: 0.18, to: { y: -40, opacity: 0 }, label: "meta" })}>
              {profile.available && profile.availabilityLabel ? (
                <p className="hero-in inline-flex items-center gap-3 rounded-full border border-white/10 bg-white/4 py-1 pr-3.5 pl-1 text-xs font-medium text-white/80 sm:text-sm" style={{ "--d": "700ms" }}>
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
                <div
                  className="hero-portrait absolute top-[47%] right-[2%] z-20 hidden w-[clamp(9rem,17vw,15.5rem)] md:block"
                  aria-hidden="true"
                  {...seq({ at: 0, dur: 0.42, ease: "power2.in", to: { xPercent: 60, yPercent: -70, rotation: 24, scale: 0.55, opacity: 0 }, label: "portrait leaves" })}
                >
                  <div className="hero-portrait-frame relative aspect-4/5 overflow-hidden rounded-[1.25rem] bg-white shadow-window">
                    <Image
                      src={profile.heroPhoto}
                      {...remoteImageProps(profile.heroPhoto)}
                      alt=""
                      fill
                      priority
                      sizes="(max-width: 1024px) 19vw, 272px"
                      className="hero-portrait-img object-cover object-top"
                    />
                  </div>
                </div>
              )}

              <h1
                id="hero-title"
                className="relative z-10 font-heading text-white"
                {...seq([
                  { at: 0, dur: 0.45, targets: ".hero-name .pm-line:first-child", to: { xPercent: -34 }, ease: "power1.in", label: "name splits" },
                  { at: 0, dur: 0.45, targets: ".hero-name .pm-line:last-child", to: { xPercent: 26 }, ease: "power1.in" },
                  {
                    at: 0.06,
                    dur: 0.36,
                    targets: ".hero-name .pm-char",
                    to: { yPercent: "random(-180, 160)", rotation: "random(-40, 40)", opacity: 0 },
                    ease: "power2.in",
                    stagger: { each: 0.012, from: "edges" },
                    label: "letters scatter",
                  },
                  { at: 0.02, dur: 0.22, targets: ".hero-role", to: { y: -60, opacity: 0 } },
                ])}
              >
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
                <span className="hero-text hero-role mt-5 block max-w-xl text-xl font-semibold tracking-tight text-accent-light sm:text-2xl lg:mt-6 lg:text-[1.75rem]" style={{ "--d": "520ms" }}>
                  {profile.title}
                  {profile.tagline ? <span className="block text-white/85">{profile.tagline}</span> : null}
                </span>
              </h1>
            </div>

            <div
              className="mt-6 grid gap-8 lg:mt-auto lg:grid-cols-12 lg:items-end lg:gap-10 lg:pt-10"
              {...seq({ at: 0.04, dur: 0.24, targets: ":scope > div", to: { y: -90, opacity: 0 }, stagger: 0.03, label: "texts recede" })}
            >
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
              {...seq({ at: 0, dur: 0.1, to: { opacity: 0 } })}
              className="hero-in group mt-8 hidden items-center gap-3 self-start text-xs font-semibold tracking-[0.2em] text-white/45 uppercase transition-surface hover:text-white lg:inline-flex"
              style={{ "--d": "1200ms" }}
            >
              <span aria-hidden="true" className="hero-scroll-line relative block h-10 w-px overflow-hidden bg-white/15" data-ambient="" />
              {hero.scrollHint}
            </a>
          </Container>
        </SpotlightCard>
      </ScrollScene>

      <div id="hero-stage" className="hero-stage relative overflow-x-clip pb-16 sm:pb-24">
        <Container>
          <HeroShowcase projects={showcase} labels={hero.showcase} />
        </Container>
      </div>
      </ScrollSequence>
    </section>
  )
}
