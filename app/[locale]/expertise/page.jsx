import CtaBanner from "../../_components/CtaBanner"
import ExpertiseIllustration from "../../_components/ExpertiseIllustration"
import { Container, Icon, Reveal, SectionHeader, Tag } from "../../_components/ui"
import SpotlightCard from "../../_components/motion/interactions/SpotlightCard"
import InfiniteMarquee from "../../_components/motion/visuals/InfiniteMarquee"
import { BENTO_CLASS, bentoSpans } from "../../../lib/layout"
import { getDictionary } from "../../../lib/i18n"
import { localePath } from "../../../lib/i18n/config"
import { getExpertises } from "../../../lib/db/expertises"
import { getSkillsGroupedByCategory } from "../../../lib/db/skills"
import { buildMetadata } from "../../../lib/seo"

export const dynamic = "force-dynamic"

export async function generateMetadata({ params }) {
  const { locale } = await params
  const { expertise } = getDictionary(locale)
  return buildMetadata({
    locale,
    path: "/expertise",
    title: expertise.metaTitle,
    description: expertise.metaDescription,
  })
}

export default async function ExpertisePage({ params }) {
  const { locale } = await params
  const dict = getDictionary(locale)
  const { expertise } = dict
  const [domains, skillGroups] = await Promise.all([getExpertises(locale), getSkillsGroupedByCategory(locale)])
  const spans = bentoSpans(domains.length)
  const skillNames = [...new Set(skillGroups.flatMap((group) => group.items.filter((skill) => !skill.learning).map((skill) => skill.name)))]

  return (
    <>
      <Container className="pt-14 pb-6 sm:pt-20">
        <SectionHeader as="h1" size="display" trigger="load" title={expertise.title} intro={expertise.intro} />
      </Container>

      <section aria-labelledby="domains" className="py-10 sm:py-14">
        <Container>
          <h2 id="domains" className="mb-8 text-xs font-semibold uppercase tracking-[0.18em] text-accent-light">
            {expertise.domainsTitle}
          </h2>
          <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-6">
            {domains.map((item, index) => {
              const large = spans[index] >= 4
              return (
                <Reveal as="li" key={item.id} index={index % 3} className={BENTO_CLASS[spans[index]]}>
                  <SpotlightCard
                    className={`group flex h-full flex-col overflow-hidden rounded-card border border-line bg-surface/50 transition-surface hover:border-white/20 hover:bg-surface/80 ${
                      large ? "lg:grid lg:grid-cols-[1fr_1.1fr] lg:items-center" : ""
                    }`}
                  >
                    <div className={`border-b border-line bg-ink/40 px-6 pt-6 pb-4 ${large ? "lg:order-2 lg:h-full lg:border-b-0 lg:border-l lg:p-8" : ""}`}>
                      <ExpertiseIllustration icon={item.icon} className="mx-auto max-w-[17rem]" />
                    </div>
                    <div className={`flex flex-1 flex-col p-6 ${large ? "lg:p-8" : ""}`}>
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 items-center justify-center rounded-control bg-accent/15 text-accent-light transition-surface group-hover:bg-accent group-hover:text-white">
                          <Icon name={item.icon} size={18} />
                        </span>
                        <span aria-hidden="true" className="font-heading text-xs font-semibold text-white/35">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                      </div>
                      <h3 className={`mt-5 font-heading font-semibold tracking-tight text-white ${large ? "text-2xl" : "text-lg"}`}>{item.title}</h3>
                      <p className="mt-2 flex-1 text-[15px] leading-relaxed text-white/65">{item.description}</p>
                      {item.technologies?.length > 0 && (
                        <p className="mt-5 border-t border-white/[0.08] pt-4 text-sm text-white/55">{item.technologies.join(" · ")}</p>
                      )}
                    </div>
                  </SpotlightCard>
                </Reveal>
              )
            })}
          </ul>
        </Container>
      </section>

      {skillGroups.length > 0 && (
        <section aria-labelledby="technologies" className="py-10 sm:py-14">
          <Container>
            <SectionHeader id="technologies" title={expertise.technologiesTitle} intro={expertise.technologiesIntro} />
          </Container>
          {skillNames.length > 3 && (
            <InfiniteMarquee
              speed={Math.max(30, skillNames.length * 3)}
              decorative
              className="mt-12 border-y border-line py-6"
              gap="2.5rem"
            >
              {skillNames.map((name) => (
                <li key={name} className="tech-marquee-item font-heading text-3xl font-bold tracking-tight whitespace-nowrap sm:text-5xl">
                  {name}
                </li>
              ))}
            </InfiniteMarquee>
          )}
          <Container>
            <Reveal stagger className="mt-10 grid gap-px overflow-hidden rounded-card border border-line bg-white/[0.08] sm:grid-cols-2 lg:grid-cols-3">
              {skillGroups.map((group, index) => (
                <div key={group.category} style={{ "--i": index }} className="bg-ink p-6 transition-surface hover:bg-surface/70">
                  <h3 className="flex flex-wrap items-center gap-2 font-heading font-semibold text-white">
                    {group.category}
                    {group.learning && <Tag tone="muted">{expertise.learning}</Tag>}
                  </h3>
                  <ul className="mt-4 flex flex-wrap gap-2">
                    {group.items.map((skill) => (
                      <li key={skill.id}>
                        <Tag tone={skill.learning && !group.learning ? "muted" : "default"}>
                          {skill.name}
                          {skill.learning && !group.learning && (
                            <span className="sr-only"> ({expertise.learning})</span>
                          )}
                        </Tag>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </Reveal>
          </Container>
        </section>
      )}

      <CtaBanner
        title={dict.cta.title}
        text={dict.cta.text}
        href={localePath(locale, "/contact")}
        button={dict.cta.button}
      />
    </>
  )
}
