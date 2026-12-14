import Image from "next/image"
import { Download } from "lucide-react"
import { ButtonLink, Container, Reveal, SectionHeader } from "@/shared/ui/primitives"
import SplitText from "@/shared/motion/text/SplitText"
import ScrollScene from "@/shared/motion/scroll/ScrollScene"
import Parallax from "@/shared/motion/scroll/Parallax"
import { getDictionary } from "@/shared/i18n"
import { getLocalizedProfile } from "@/features/profile/server/db"
import { getExperiences } from "@/features/content/server/experiences"
import { buildMetadata } from "@/shared/seo/seo"
import { formatExperiencePeriod } from "@/shared/format/public"
import { toRoman } from "@/shared/motion/core/motion.utils"
import { remoteImageProps } from "@/features/media/domain/media-url"

export const dynamic = "force-dynamic"

export async function generateMetadata({ params }) {
  const { locale } = await params
  const { about } = getDictionary(locale)
  return buildMetadata({ locale, path: "/about", title: about.metaTitle, description: about.metaDescription })
}

/**
 * Editorial "About" page (R2 storytelling): display title, lead revealed word
 * by word, portrait curtain, an evolution path drawn along a line, and the
 * experiences as numbered chapters whose roman numeral (and real period, when
 * entered in the admin) stays sticky while the chapter is read.
 */
export default async function AboutPage({ params }) {
  const { locale } = await params
  const dict = getDictionary(locale)
  const { about, home } = dict
  const [profile, experiences] = await Promise.all([getLocalizedProfile(locale), getExperiences(locale)])

  return (
    <>
      <Container className="grid gap-12 pt-14 pb-16 sm:pt-20 lg:grid-cols-[1fr_340px] lg:gap-20">
        <div>
          <SectionHeader as="h1" size="display" trigger="load" title={about.title} />
          <SplitText
            as="p"
            text={about.lead}
            trigger="load"
            effect="rise"
            from="45%"
            delay={380}
            stagger={28}
            duration={700}
            className="mt-8 max-w-2xl font-heading text-xl leading-snug text-white sm:text-[1.65rem]"
          />
          <div className="mt-10 max-w-2xl space-y-5 text-base leading-relaxed text-white/75 sm:text-[17px]">
            {about.story.map((paragraph, index) => (
              <p key={paragraph.slice(0, 32)} className="load-in" style={{ "--d": `${450 + index * 90}ms` }}>
                {paragraph}
              </p>
            ))}
          </div>
          {profile.cvUrl && (
            <Reveal className="mt-10">
              <ButtonLink href={profile.cvUrl} variant="secondary" download data-track="cv_download" data-track-from="about">
                <Download size={18} aria-hidden="true" />
                {about.resumeCta}
              </ButtonLink>
            </Reveal>
          )}
        </div>

        {profile.heroPhoto && (
          <Parallax range={60} className="relative mx-auto w-full max-w-xs self-start lg:mx-0 lg:mt-24">
            <div className="about-portrait relative aspect-4/5 overflow-hidden rounded-[1.75rem] border border-white/10 bg-white shadow-window">
              <Image src={profile.heroPhoto} {...remoteImageProps(profile.heroPhoto)} alt={dict.hero.photoAlt} fill priority sizes="(max-width: 1024px) 320px, 340px" className="about-portrait-img object-cover object-top" />
            </div>
            <span aria-hidden="true" className="absolute -bottom-5 -left-5 -z-10 h-full w-full rounded-[1.75rem] border border-accent-light/25" />
          </Parallax>
        )}
      </Container>

      {/* Evolution: steps placed along a line that draws itself. */}
      <section aria-labelledby="path" data-tone="surface" className="border-y border-white/6 bg-surface/40 py-16 sm:py-24">
        <Container>
          <SectionHeader id="path" title={about.pathTitle} />
          {/* V2: the line draws and each step lights up with the scroll (both directions). */}
          <ScrollScene as="ol" className="about-path relative mt-12 grid gap-4 sm:grid-cols-3 lg:grid-cols-6 lg:gap-3" style={{ "--steps": about.path.length }}>
            {about.path.map((step, index) => (
              <li key={step} style={{ "--i": index }} className="relative rounded-card border border-line bg-ink p-4 pt-5 transition-surface hover:border-accent-light/40">
                <span className="font-heading text-sm font-bold text-accent-light" aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <p className="mt-2 text-sm font-medium text-white">{step}</p>
              </li>
            ))}
          </ScrollScene>
        </Container>
      </section>

      {experiences.length > 0 && (
        <section id="experience" aria-labelledby="experience-title" data-tone="deep" className="py-16 sm:py-24">
          <Container>
            <SectionHeader id="experience-title" title={about.experienceTitle} />
            <ol className="mt-14">
              {experiences.map((exp, index) => {
                const period = formatExperiencePeriod(exp, locale, about.present)
                return (
                  <ScrollScene as="li" key={exp.id} className="chapter grid gap-6 border-t border-line py-12 lg:grid-cols-[260px_1fr] lg:gap-16 lg:py-16">
                    <div className="lg:sticky lg:top-28 lg:self-start">
                      <p aria-hidden="true" className="chapter-numeral font-heading leading-none font-extrabold tracking-[-0.05em]">
                        {toRoman(experiences.length - index)}
                      </p>
                      {period && <p className="mt-3 font-heading text-lg font-semibold text-white">{period}</p>}
                      {exp.location && <p className="mt-1 text-sm text-white/50">{exp.location}</p>}
                      {exp.current && (
                        <p className="mt-4 inline-flex rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
                          {about.currentRole}
                        </p>
                      )}
                    </div>
                    <div>
                      <SplitText as="h3" text={exp.company} className="font-heading text-3xl font-bold tracking-[-0.02em] text-white sm:text-4xl" />
                      <Reveal as="p" delay={150} className="mt-2 text-lg font-medium text-accent-light">
                        {exp.role}
                      </Reveal>
                      <Reveal delay={260}>
                        {exp.description && <p className="mt-5 max-w-2xl text-base leading-relaxed text-white/75 sm:text-[17px]">{exp.description}</p>}
                        {exp.missions?.length > 0 && (
                          <ul className="mt-5 max-w-2xl space-y-2.5 text-[15px] text-white/70 sm:text-base">
                            {exp.missions.map((mission) => (
                              <li key={mission} className="flex gap-3 leading-relaxed">
                                <span aria-hidden="true" className="mt-[0.65em] h-1.5 w-1.5 shrink-0 rounded-full bg-accent-light/70" />
                                <span>{mission}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                        {exp.technologies?.length > 0 && <p className="mt-5 text-sm text-white/50">{exp.technologies.join(" · ")}</p>}
                      </Reveal>
                    </div>
                  </ScrollScene>
                )
              })}
            </ol>
          </Container>
        </section>
      )}

      <section aria-labelledby="collaboration" className="border-t border-white/6 py-16 sm:py-20">
        <Container className="grid gap-8 lg:grid-cols-2">
          <SectionHeader id="collaboration" title={about.collaborationTitle} intro={home.collaboration.text} />
          <Reveal as="ul" stagger className="flex flex-wrap content-start gap-3 lg:justify-end lg:pt-2">
            {home.collaboration.partners.map((partner, index) => (
              <li key={partner} style={{ "--i": index }} className="rounded-full border border-white/10 px-4 py-2 text-sm text-white/75">
                {partner}
              </li>
            ))}
          </Reveal>
        </Container>
      </section>

    </>
  )
}
