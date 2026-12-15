import Image from "next/image"
import { MapPin } from "lucide-react"
import { Container } from "@/shared/ui/primitives"
import { HeroActions, HeroAvailability, HeroLinks, nameLines } from "../HeroParts"
import { ProductWindow, sketchVariant } from "../ProductFrames"
import { isPrivateProject } from "@/features/projects/domain/presentation"
import { remoteImageProps } from "@/features/media/domain/media-url"

/**
 * First screen of a seasonal edition (refonte des éditions saisonnières).
 *
 * One semantic structure for the three editions — availability, <h1> with the
 * name and the role, promise, the two CTAs, the professional links, the real
 * portrait — and three compositions chosen by `edition` (registry key):
 *   atelier  (Noël)       night scene, text left, portrait in a lit frame on
 *                         the right, other products on a bench in front of it
 *   aube     (Pâques)     ivory surface, portrait standing in an arch on the
 *                         left, open text column on the right
 *   chapitre (Nouvel An)  ink and silver, asymmetric: the name dominates, the
 *                         year is drawn behind, the portrait is a sharp cut
 * Layout uses container queries (editions.css), so the admin preview renders
 * the same component at a desktop or mobile width inside its frame.
 * Nothing is withheld at first paint: only ornaments animate (motion allowed).
 *
 * @param {{ edition: "atelier" | "aube" | "chapitre", year?: number | null, locale: string, profile: object,
 *   dict: object, products?: object[], priority?: boolean }} props
 */
export default function EditionHero({ edition, year = null, locale, profile, dict, products = [], priority = true }) {
  const { hero } = dict
  const lines = nameLines(profile.name)
  const longest = Math.max(...lines.map((line) => line.length), 4)
  const bench = edition === "atelier" ? products.slice(0, 2) : []

  return (
    <section aria-labelledby="hero-title" data-tone="deep" data-edition-hero={edition} className="edition-hero">
      <div aria-hidden="true" className="ed-backdrop">
        {edition === "chapitre" && year ? <EditionYear year={year} /> : null}
      </div>

      <Container className="ed-grid">
        <div className="ed-copy">
          <div className="ed-meta">
            <HeroAvailability profile={profile} animated={false} />
            {profile.location && (
              <p className="ed-location">
                <MapPin size={14} aria-hidden="true" />
                {profile.location}
              </p>
            )}
          </div>

          <h1 id="hero-title" className="ed-title">
            <span className="ed-name" style={{ "--name-chars": longest }}>
              {lines.map((line) => (
                <span key={line} className="ed-name-line">
                  {line}
                </span>
              ))}
            </span>
            <span className="ed-role">
              {profile.title}
              {profile.tagline ? <span className="ed-tagline">{profile.tagline}</span> : null}
            </span>
          </h1>

          <p className="ed-promise">{profile.promise}</p>

          <HeroActions locale={locale} hero={hero} animated={false} className="ed-actions" />
          <HeroLinks profile={profile} hero={hero} dict={dict} animated={false} className="ed-links" showLocation={false} />
        </div>

        <div className="ed-stage">
          {profile.heroPhoto && (
            <div className="ed-portrait">
              <span aria-hidden="true" className="ed-portrait-light" />
              <div className="ed-portrait-frame">
                <Image
                  src={profile.heroPhoto}
                  {...remoteImageProps(profile.heroPhoto)}
                  alt={hero.photoAlt}
                  fill
                  priority={priority}
                  sizes="(max-width: 640px) 40vw, 420px"
                  className="ed-portrait-img"
                />
              </div>
              <span aria-hidden="true" className="ed-portrait-line" />
            </div>
          )}

          {bench.length > 0 && (
            <figure className="ed-bench">
              <figcaption className="sr-only">
                {dict.edition.productsLabel} : {bench.map((project) => project.title).join(", ")}
              </figcaption>
              {bench.map((project, index) => (
                <div key={project.slug} className="ed-bench-item" style={{ "--bench": index }}>
                  <ProductWindow
                    image={project.images?.[0]}
                    alt={project.images?.[0] ? project.title : `${hero.showcase.sketchNote} — ${project.title}`}
                    label={project.title}
                    isPrivate={isPrivateProject(project)}
                    variant={sketchVariant(project)}
                    sizes="(max-width: 640px) 50vw, 300px"
                  />
                </div>
              ))}
            </figure>
          )}

          {/* Ornamental layer of the edition (snow, confetti…): kept around the portrait, never over the text. */}
          <div data-edition-ornaments="" aria-hidden="true" className="ed-ornaments" />
        </div>
      </Container>
    </section>
  )
}

/** The celebrated year, drawn as an outline behind the composition (decorative). */
export function EditionYear({ year, className = "" }) {
  return (
    <svg className={`ed-year ${className}`} viewBox="0 0 1000 300" preserveAspectRatio="xMaxYMid meet" focusable="false">
      <text x="1000" y="262" textAnchor="end" className="ed-year-text">
        {year}
      </text>
    </svg>
  )
}
