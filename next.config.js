// next.config.js
const storageUrl = process.env.STORAGE_API_URL ? new URL(process.env.STORAGE_API_URL) : null;

/** Old URLs (before the v2 restructuring) kept alive with permanent redirects. */
const legacyRedirects = [
  { source: "/projets/rhvedem", destination: "/work/rh-vedem" },
  { source: "/projets/plateforme-ticketing", destination: "/work/ticketing" },
  { source: "/projets/intranet-entreprise", destination: "/work/intranet" },
  { source: "/projets/:slug", destination: "/work/:slug" },
  { source: "/projets", destination: "/work" },
  { source: "/expertises", destination: "/expertise" },
  { source: "/parcours", destination: "/about#experience" },
  { source: "/mentions-legales", destination: "/legal" },
  { source: "/confidentialite", destination: "/privacy" },
  // Admin module removed in v2 (brand settings had no effect on the site).
  { source: "/admin/identite", destination: "/admin/parametres" },
].map((redirect) => ({ ...redirect, permanent: true }));

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Host allowed by images.remotePatterns, read by remoteImageProps (features/media/domain/media-url.js).
  env: { NEXT_PUBLIC_IMAGE_HOST: storageUrl ? storageUrl.host : "" },
  experimental: {
    // Uploads go through Server Actions, whose default limit is 1 MB. Vercel caps
    // request bodies at 4.5 MB, so files are limited to 4 MB (see features/media/server/storage.js).
    serverActions: { bodySizeLimit: "4.5mb" },
  },
  images: {
    formats: ["image/avif", "image/webp"],
    // Optimised derivatives of published screenshots expire with the media route cache
    // (s-maxage=300): unpublishing or hiding screenshots is effective within 5 minutes.
    // Preview URLs (signed, 1 h) never use the optimiser (features/media/server/access.js mediaImageProps).
    minimumCacheTTL: 300,
    remotePatterns: storageUrl
      ? [
          {
            protocol: storageUrl.protocol.replace(":", ""),
            hostname: storageUrl.hostname,
            port: storageUrl.port || "",
            pathname: "/uploads/**",
          },
        ]
      : [],
  },
  async redirects() {
    return legacyRedirects;
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      // PS Admin PWA (docs/admin-pwa/ADMIN_PWA_ARCHITECTURE.md).
      {
        source: "/admin/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        // The worker lives in /admin/ but must also control "/admin" itself (no trailing
        // slash, see shared/pwa/config.js): allowed scope widened to "/admin" only, never "/".
        source: "/admin/sw.js",
        headers: [
          { key: "Service-Worker-Allowed", value: "/admin" },
          { key: "Cache-Control", value: "no-cache, max-age=0, must-revalidate" },
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
        ],
      },
      {
        source: "/admin/icons/:file",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
      },
    ];
  },
};

module.exports = nextConfig;
