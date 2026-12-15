import Link from "next/link"
import { ArrowRight, ArrowUpRight, Github, Linkedin, Mail } from "lucide-react"
import Logo, { MonogramShapes } from "./Logo"
import { Eyebrow } from "@/shared/ui/primitives"
import SplitText from "@/shared/motion/text/SplitText"
import RollingText from "@/shared/motion/text/RollingText"
import MagneticButton from "@/shared/motion/interactions/MagneticButton"
import AnimatedSVG from "@/shared/motion/visuals/AnimatedSVG"
import ScrollScene from "@/shared/motion/scroll/ScrollScene"
import ScrollTextFill from "@/shared/motion/text/ScrollTextFill"
import { localePath } from "@/shared/i18n/config"

const NAV = ["work", "expertise", "about", "contact"]

const footerLink = "group inline-flex min-h-10 items-center gap-2 text-white/65 transition-surface hover:text-white"

/**
 * Closing of every page (R2 "Parlons de votre projet."):
 * a large statement revealed by mask (S1), a round magnetic call to action
 * (S6), the PS monogram drawing itself (S2), then the useful links.
 * Motion follows the OS setting only; the way back to the top is <BackToTop>.
 */
export default function Footer({ locale, dict, profile, editionControls = null }) {
  const year = new Date().getFullYear()
  if (!profile) return null

  const socials = [
    profile.github && { href: profile.github, label: "GitHub", icon: Github, external: true, track: "github_click" },
    profile.linkedin && { href: profile.linkedin, label: "LinkedIn", icon: Linkedin, external: true, track: "linkedin_click" },
    profile.email && { href: `mailto:${profile.email}`, label: profile.email, icon: Mail, external: false },
  ].filter(Boolean)

  return (
    <footer data-tone="deep" className="site-footer relative overflow-hidden border-t border-line bg-ink">
      {/* Closing statement. V2: the footer is revealed from underneath — its
          content rises from behind the page edge while the footer scrolls in. */}
      <ScrollScene className="footer-reveal relative mx-auto max-w-page px-4 pt-20 pb-16 sm:px-6 sm:pt-28 sm:pb-20">
        <AnimatedSVG
          viewBox="0 0 618 768"
          className="footer-monogram pointer-events-none absolute top-16 right-4 hidden h-72 text-accent/25 sm:right-6 lg:block"
          stroke={3}
        >
          <MonogramShapes />
        </AnimatedSVG>

        <Eyebrow className="mb-6">{dict.footer.closingEyebrow}</Eyebrow>
        <SplitText
          as="p"
          text={dict.cta.title}
          className="max-w-4xl font-heading text-[2.6rem] leading-[0.98] font-bold tracking-[-0.035em] text-balance text-white xs:text-5xl sm:text-7xl lg:text-[5.5rem]"
        />
        <div className="mt-10 flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-10">
          <MagneticButton strength={0.35} radius={200}>
            <Link
              href={localePath(locale, "/contact")}
              data-track="contact_click"
              data-track-from="footer"
              className="footer-cta group relative inline-flex h-36 w-36 flex-col items-center justify-center gap-2 rounded-full bg-accent text-center text-sm font-semibold text-white shadow-[0_20px_60px_-20px_rgb(37_99_235/0.9)] transition-surface hover:bg-[#1d4fd8] sm:h-40 sm:w-40"
            >
              <span data-magnetic-inner="" className="flex flex-col items-center gap-2 px-4">
                <ArrowRight size={22} aria-hidden="true" className="arrow-nudge" />
                {dict.cta.button}
              </span>
            </Link>
          </MagneticButton>
          {profile.email && (
            <a href={`mailto:${profile.email}`} className="group inline-flex min-h-11 items-center gap-2 py-1 font-heading text-lg font-semibold break-all text-white/80 transition-surface hover:text-white sm:text-xl">
              <RollingText>{profile.email}</RollingText>
              <ArrowUpRight size={18} aria-hidden="true" className="shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </a>
          )}
        </div>
      </ScrollScene>

      {/* Monumental signature: the outlined name fills in as the page ends. */}
      <div aria-hidden="true" className="relative overflow-hidden px-4 sm:px-6">
        <ScrollTextFill
          as="p"
          variant="stroke"
          text={profile.name}
          start={0.08}
          end={0.42}
          className="footer-giant mx-auto max-w-page font-heading font-extrabold tracking-[-0.05em] whitespace-nowrap text-white uppercase"
        />
      </div>

      <div className="relative mx-auto grid max-w-page gap-10 border-t border-line px-4 py-12 sm:px-6 md:grid-cols-[1.3fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-3">
            <Logo className="h-10 w-10" />
            <div>
              <p className="font-heading font-semibold text-white">{profile.name}</p>
              <p className="text-sm text-white/60">
                {profile.title}
                {profile.tagline ? ` · ${profile.tagline}` : ""}
              </p>
            </div>
          </div>
          {profile.location && <p className="mt-5 text-sm text-white/50">{profile.location}</p>}
        </div>

        <nav aria-label={dict.footer.navTitle}>
          <p className="text-xs font-semibold tracking-[0.14em] text-white/45 uppercase">{dict.footer.navTitle}</p>
          <ul className="mt-3 text-sm">
            {NAV.map((key) => (
              <li key={key}>
                <Link href={localePath(locale, `/${key}`)} className={footerLink}>
                  <RollingText>{dict.nav[key]}</RollingText>
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <p className="text-xs font-semibold tracking-[0.14em] text-white/45 uppercase">{dict.footer.contactTitle}</p>
          <ul className="mt-3 text-sm">
            {socials
              .filter((social) => social.external)
              .map(({ href, label, icon: Icon, track }) => (
                <li key={label}>
                  <a href={href} target="_blank" rel="noopener noreferrer" data-track={track} data-track-from="footer" className={footerLink}>
                    <Icon size={16} aria-hidden="true" className="shrink-0" />
                    <RollingText>{label}</RollingText>
                    <ArrowUpRight size={13} aria-hidden="true" className="opacity-0 transition-surface group-hover:opacity-100" />
                    <span className="sr-only">{dict.a11y.newTab}</span>
                  </a>
                </li>
              ))}
          </ul>
        </div>

      </div>

      {/* Seasonal edition: the visitor's display choices (persistent, reversible). */}
      {editionControls && (
        <section aria-labelledby="edition-prefs" className="relative border-t border-line">
          <div className="edition-footer-prefs mx-auto max-w-page px-4 py-6 sm:px-6 md:grid-cols-[1.3fr_2fr] md:items-center md:gap-10">
            <div>
              <h2 id="edition-prefs" className="text-xs font-semibold tracking-[0.14em] text-white/60 uppercase">
                {dict.edition.footerTitle}
              </h2>
              <p className="mt-2 max-w-md text-sm text-white/55">{dict.edition.footerNote}</p>
            </div>
            <div className="-mx-2">{editionControls}</div>
          </div>
        </section>
      )}

      <div className="relative border-t border-line">
        <div className="mx-auto flex max-w-page flex-col gap-2 px-4 py-5 text-xs text-white/50 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            © {year} {profile.name}. {dict.footer.rights} <span className="hidden md:inline">{dict.footer.signature}</span>
          </p>
          <nav aria-label={dict.a11y.footerNav} className="flex gap-5">
            <Link href={localePath(locale, "/legal")} className="inline-flex min-h-10 items-center hover:text-white">
              {dict.footer.legal}
            </Link>
            <Link href={localePath(locale, "/privacy")} className="inline-flex min-h-10 items-center hover:text-white">
              {dict.footer.privacy}
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  )
}
