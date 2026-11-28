import { sora, inter } from "../fonts";
import "../globals.css";
import "./admin.css";
import AdminToaster from "./_pwa/AdminToaster";
import PwaRuntime from "./_pwa/PwaRuntime";
import {
  PWA_APPLE_ICON,
  PWA_FAVICON,
  PWA_ICONS,
  PWA_MANIFEST_URL,
  PWA_NAME,
  PWA_SHORT_NAME,
  PWA_THEME_COLOR,
} from "../../lib/pwa/config";

/**
 * Root layout of the administration — and of the PS Admin PWA. The manifest,
 * icons and Service Worker are declared here only: the public portfolio has
 * its own root layout (app/[locale]/layout.jsx) and never loads any of it.
 * These config values replace the root file-based manifest/icons for /admin.
 */
export const metadata = {
  title: "Administration — Paterne SEKA",
  description: PWA_NAME,
  applicationName: PWA_SHORT_NAME,
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  manifest: PWA_MANIFEST_URL,
  icons: {
    icon: [
      { url: PWA_FAVICON, sizes: "32x32", type: "image/png" },
      ...PWA_ICONS.filter((icon) => icon.purpose === "any").map(({ src, sizes, type }) => ({ url: src, sizes, type })),
    ],
    apple: [{ url: PWA_APPLE_ICON, sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: { capable: true, title: PWA_SHORT_NAME, statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false, email: false, address: false },
  other: { "mobile-web-app-capable": "yes" },
};

/** viewport-fit=cover for the safe areas; user zoom is never disabled. */
export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: PWA_THEME_COLOR,
  colorScheme: "light",
};

export default function AdminRootLayout({ children }) {
  return (
    <html lang="fr">
      <body className={`${sora.variable} ${inter.variable} admin-app antialiased bg-[#f5f6f8] text-navy`}>
        <AdminToaster />
        <PwaRuntime />
        {children}
      </body>
    </html>
  );
}
