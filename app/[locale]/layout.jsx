import { notFound } from "next/navigation";
import { sora, inter } from "../fonts";
import "../globals.css";
import Navbar from "../_components/Navbar";
import Footer from "../_components/Footer";
import MotionObserver from "@/shared/motion/core/MotionObserver"
import MotionProvider from "@/shared/motion/core/MotionProvider"
import BackToTop from "../_components/BackToTop"
import TransitionProvider from "@/shared/motion/transitions/TransitionProvider"
import { Monogram } from "../_components/Logo"
import CustomCursor from "@/shared/motion/interactions/CustomCursor"
import SmoothScroll from "@/shared/motion/engines/smooth-scroll"
import ToneShift from "@/shared/motion/scroll/ToneShift"
import { motionBootScript } from "@/shared/motion/core/motion.utils";
import AnalyticsListener from "../_components/AnalyticsListener";
import CommandPalette from "../_components/CommandPalette";
import { getProjects } from "@/features/projects/server/db";
import { getDictionary } from "@/shared/i18n";
import { isLocale, locales } from "@/shared/i18n/config";
import { buildMetadata } from "@/shared/seo/seo";
import { getLocalizedProfile } from "@/features/profile/server/db";
import { getSiteSettings } from "@/features/settings/server/db";
import { frenchTypography } from "@/shared/i18n/typography";
import { getRequestAppearance } from "../../features/appearance/server/request.js";
import EventLayer from "../../features/appearance/components/EventLayer";
import EditionControls from "../../features/appearance/components/EditionControls";
import { eventBootScript } from "../../features/appearance/domain/boot.js";

/** Labels of the visitor controls of a seasonal edition. */
function editionLabels(dict, appearance) {
  const { edition } = dict;
  const theme = appearance.suspended?.theme ?? appearance.theme;
  return {
    hide: edition.hideDecor,
    show: edition.showDecor,
    dismiss: edition.dismiss,
    classic: edition.classic,
    restore: edition.restore.replace("{edition}", edition.names[theme] ?? edition.names.custom),
    group: edition.controlsLabel,
  };
}

export const dynamicParams = false;

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }) {
  const { locale } = await params;
  const dict = getDictionary(locale);
  const settings = await getSiteSettings();

  // The admin SEO settings are written in French: they only override the French version.
  const title = (locale === "fr" && frenchTypography(settings?.seoTitle)) || dict.meta.defaultTitle;
  const description = (locale === "fr" && frenchTypography(settings?.seoDescription)) || dict.meta.description;

  return {
    ...buildMetadata({ locale, path: "/", title: { absolute: title }, description }),
    title: { default: title, template: `%s — ${dict.meta.siteName}` },
    applicationName: dict.meta.siteName,
    authors: [{ name: dict.meta.siteName }],
    creator: dict.meta.siteName,
    formatDetection: { telephone: false },
  };
}

export const viewport = {
  themeColor: "#09131e",
  colorScheme: "dark",
};

export default async function LocaleLayout({ children, params }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const dict = getDictionary(locale);
  const [profile, appearance, projects] = await Promise.all([getLocalizedProfile(locale), getRequestAppearance(locale), getProjects(locale)]);
  const eventTheme = appearance.theme !== "normal";
  // Event palette and edition applied before the first paint (server decision, no flash).
  const htmlStyle = eventTheme
    ? {
        "--color-accent": appearance.colors.accent,
        "--color-accent-light": appearance.colors.accentLight,
        ...(appearance.editionYear ? { "--edition-year": JSON.stringify(String(appearance.editionYear)) } : {}),
      }
    : undefined;
  const labels = editionLabels(dict, appearance);
  // Command palette: published projects only, title and slug (nothing else is sent).
  const paletteProjects = projects.map(({ slug, title }) => ({ slug, title }));

  return (
    // suppressHydrationWarning: the boot script sets data-motion* on <html> before hydration.
    <html
      lang={locale}
      suppressHydrationWarning
      style={htmlStyle}
      data-event-theme={eventTheme ? appearance.theme : undefined}
      data-event-badge={eventTheme && appearance.badge !== "none" ? appearance.badge : undefined}
      data-event-pattern={eventTheme && appearance.pattern ? appearance.pattern : undefined}
      data-event-palette={eventTheme ? appearance.palette : undefined}
      data-edition={appearance.edition ?? undefined}
    >
      <body className={`${sora.variable} ${inter.variable} site antialiased`}>
        {/* Before first paint: motion preference, reduced motion and first-visit intro. */}
        <script dangerouslySetInnerHTML={{ __html: motionBootScript({ pin: true }) }} />
        {/* Always present (stable tree when "rendu classique" refreshes the layout): visitor choices before first paint. */}
        <script dangerouslySetInnerHTML={{ __html: eventBootScript(`${appearance.theme}:${appearance.eventSlug ?? ""}:${appearance.message}`) }} />
        <MotionProvider profile="showcase">
        <TransitionProvider
          labels={{ "/": dict.nav.home, "/work": dict.nav.work, "/expertise": dict.nav.expertise, "/about": dict.nav.about, "/contact": dict.nav.contact }}
          mark={<Monogram />}
        >
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-60 focus:rounded-control focus:bg-accent focus:px-4 focus:py-2.5 focus:font-semibold focus:text-white"
        >
          {dict.a11y.skipToContent}
        </a>
        <Navbar locale={locale} nav={dict.nav} a11y={dict.a11y} cvUrl={profile?.cvUrl} paletteLabel={dict.palette.open} />
        <EventLayer view={appearance} labels={labels} />
        <main id="main" tabIndex={-1} className="pt-16 outline-none">
          {children}
        </main>
        <Footer
          locale={locale}
          dict={dict}
          profile={profile}
          editionControls={eventTheme || appearance.suspended ? <EditionControls view={appearance} labels={labels} placement="footer" /> : null}
        />
        <BackToTop label={dict.footer.backToTop} />
        <MotionObserver />
        <CustomCursor />
        <SmoothScroll />
        <ToneShift />
        <AnalyticsListener />
        <CommandPalette locale={locale} nav={dict.nav} palette={dict.palette} projects={paletteProjects} cvUrl={profile?.cvUrl} />
        </TransitionProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
