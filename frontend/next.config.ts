import type { NextConfig } from "next";

const POSTHOG_HOST =
  process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://us.i.posthog.com";

// Sanity's image CDN — where CMS-hosted media (e.g. team/author photos) is served
// from once editors upload it. Content itself is read server-side, so it needs no
// CSP entry; only browser-loaded images do.
const SANITY_IMAGE_CDN = "https://cdn.sanity.io";

const isDev = process.env.NODE_ENV === "development";

/**
 * Content Security Policy.
 *
 * `script-src` keeps `'unsafe-inline'`. The alternative is a per-request nonce,
 * which means generating one in middleware and threading it through — and a
 * nonce that changes per request cannot be baked into a static page, so it
 * would force every route off ISR and into dynamic rendering. For a marketing
 * site whose only inline scripts are Next's own bootstrap and JSON-LD (escaped
 * through `jsonLdScript`), that trade isn't worth it.
 *
 * The directives that cost nothing are still worth having, and several of them
 * bound real damage: `object-src 'none'` kills plugin-based payloads,
 * `base-uri 'self'` stops an injected `<base>` re-pointing every relative URL,
 * `form-action 'self'` stops an injected form posting form data off-site, and
 * `frame-ancestors 'none'` blocks clickjacking.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} ${POSTHOG_HOST}`,
  // Tailwind v4 and the GSAP/Three inline styles both need this.
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${SANITY_IMAGE_CDN}`,
  "font-src 'self' data:",
  `connect-src 'self' ${POSTHOG_HOST}${isDev ? " ws: http://localhost:*" : ""}`,
  // The contact page embeds a Google Maps iframe from `global.mapEmbedUrl`.
  "frame-src 'self' https://www.google.com https://maps.google.com",
  "media-src 'self'",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  // Dev runs on plain http://localhost; upgrading those requests to https
  // would break every local asset.
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Redundant next to `frame-ancestors`, kept for browsers that predate it.
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  /**
   * Not a security header — one of the site's Easter eggs, for whoever reads
   * response headers out of habit. Redeemed in the hidden terminal; see
   * `src/lib/eggs.ts`. Costs ~70 bytes per response.
   *
   * ASCII only, and that is not a style preference: header values are
   * byte-strings, so a stray em dash here makes Node throw ERR_INVALID_CHAR
   * while writing the response — on every route, for every visitor. An Easter
   * egg is not worth an outage. Keep it to printable ASCII.
   */
  {
    key: "X-Converge-Hint",
    value:
      "You read headers. We like that. passphrase=summit - redeem at /hidden",
  },
];

const nextConfig: NextConfig = {
  // Removes the `X-Powered-By: Next.js` version banner.
  poweredByHeader: false,

  images: {
    /**
     * No page renders CMS-hosted media yet, but the schema has image fields
     * (author/team `userImage`) that editors will populate. Allowing Sanity's
     * image CDN now means the first uploaded photo works at runtime instead of
     * throwing.
     */
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cdn.sanity.io",
        pathname: "/images/**",
      },
    ],
  },

  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
