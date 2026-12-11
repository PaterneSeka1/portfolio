import { notFound } from "next/navigation";
import { sora, inter } from "../fonts";
import "../globals.css";
import Navbar from "../_components/Navbar";
import Footer from "../_components/Footer";
import MotionObserver from "../_components/motion/core/MotionObserver"
import MotionProvider from "../_components/motion/core/MotionProvider"
import BackToTop from "../_components/BackToTop"
import PageTransition from "../_components/motion/transitions/PageTransition"
import CustomCursor from "../_components/motion/interactions/CustomCursor"
import SmoothScroll from "../_components/motion/engines/smooth-scroll"
import ToneShift from "../_components/motion/scroll/ToneShift"
import { motionBootScript } from "../_components/motion/core/motion.utils";
import AnalyticsListener from "../_components/AnalyticsListener";
import { getDictionary } from "@/shared/i18n";
import { isLocale, locales } from "@/shared/i18n/config";
import { buildMetadata } from "@/shared/seo/seo";
import { getLocalizedProfile } from "@/features/profile/server/db";
import { getSiteSettings } from "@/features/settings/server/db";
import { frenchTypography } from "@/shared/i18n/typography";
import { getPublicAppearance } from "../../features/appearance/server/appearance.js";
import EventLayer from "../../features/appearance/components/EventLayer";
import { eventBootScript } from "../../features/appearance/domain/boot.js";

const EVENT_LABELS = {
  fr: { hide: "Masquer les décors", show: "Afficher les décors", dismiss: "Fermer le message" },
  en: { hide: "Hide decorations", show: "Show decorations", dismiss: "Close the message" },
};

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
  const [profile, appearance] = await Promise.all([getLocalizedProfile(locale), getPublicAppearance(locale)]);
  const eventTheme = appearance.theme !== "normal";
  // Event palette applied before the first paint (server decision, no flash).
  const htmlStyle = eventTheme ? { "--color-accent": appearance.colors.accent, "--color-accent-light": appearance.colors.accentLight } : undefined;

  return (
    // suppressHydrationWarning: the boot script sets data-motion* on <html> before hydration.
    <html
      lang={locale}
      suppressHydrationWarning
      style={htmlStyle}
      data-event-theme={eventTheme ? appearance.theme : undefined}
      data-event-badge={eventTheme && appearance.badge !== "none" ? appearance.badge : undefined}
      data-event-pattern={eventTheme && appearance.pattern ? appearance.pattern : undefined}
    >
      <body className={`${sora.variable} ${inter.variable} site antialiased`}>
        {/* Before first paint: motion preference, reduced motion and first-visit intro. */}
        <script dangerouslySetInnerHTML={{ __html: motionBootScript({ pin: true }) }} />
        {eventTheme && <script dangerouslySetInnerHTML={{ __html: eventBootScript(`${appearance.theme}:${appearance.eventSlug ?? ""}:${appearance.message}`) }} />}
        <MotionProvider profile="showcase">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-60 focus:rounded-control focus:bg-accent focus:px-4 focus:py-2.5 focus:font-semibold focus:text-white"
        >
          {dict.a11y.skipToContent}
        </a>
        <Navbar locale={locale} nav={dict.nav} a11y={dict.a11y} cvUrl={profile?.cvUrl} />
        <EventLayer view={appearance} labels={EVENT_LABELS[locale] ?? EVENT_LABELS.fr} />
        <main id="main" tabIndex={-1} className="pt-16 outline-none">
          <PageTransition variant="circle">{children}</PageTransition>
        </main>
        <Footer locale={locale} dict={dict} profile={profile} />
        <BackToTop label={dict.footer.backToTop} />
        <MotionObserver />
        <CustomCursor />
        <SmoothScroll />
        <ToneShift />
        <AnalyticsListener />
        </MotionProvider>
      </body>
    </html>
  );
}
