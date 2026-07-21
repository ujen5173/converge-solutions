import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans, Sora } from "next/font/google";

import { Analytics } from "@/components/analytics/posthog-provider";
import { EasterEggs } from "@/components/easter-eggs";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { BackToTop } from "@/components/motion/back-to-top";
import { Cursor } from "@/components/motion/cursor";
import { IntroLoader } from "@/components/motion/intro-loader";
import { ScrollProgress } from "@/components/motion/scroll-progress";
import { SmoothScroll } from "@/components/motion/smooth-scroll";
import { getGlobal } from "@/lib/content";
import { jsonLdScript } from "@/lib/utils";
import "./globals.css";

/**
 * Three voices, all variable fonts so each is a single file across the whole
 * weight range, all self-hosted by next/font (no render-blocking request to
 * fonts.googleapis.com) with metric-compatible fallbacks generated at build
 * time, which is what keeps the swap from shifting layout.
 *
 * Body — Plus Jakarta Sans. Replaces Inter: a taller x-height and more open
 * apertures make it hold up better at the 17px/1.75 the long-form pages use,
 * and its slightly humanist letterforms give the running text some warmth that
 * Inter's neutrality did not.
 */
const body = Plus_Jakarta_Sans({
  variable: "--font-body",
  subsets: ["latin"],
  display: "swap",
  // Trimmed from the full 200–800 range: nothing on the site sets a body
  // weight outside this, and a narrower range is a materially smaller file.
  weight: ["400", "500", "600", "700"],
});

/**
 * Display — Sora. Replaces Space Grotesk, whose quirks (the single-storey `a`,
 * the flat-sided `G`) read as decoration at headline sizes. Sora is geometric
 * and squarer, so headings keep their engineering character while staying
 * quieter behind the words.
 */
const display = Sora({
  variable: "--font-display-face",
  subsets: ["latin"],
  display: "swap",
  weight: ["500", "600", "700"],
});

/**
 * Technical voice: section indices, stat values, tags, and metadata. Gives the
 * engineering identity a typographic home and supplies true tabular numerals,
 * which the proportional faces lack.
 */
const mono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
  weight: ["400", "500"],
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Converge Solutions Technology That Moves Business Forward",
    template: "%s | Converge Solutions",
  },
  description:
    "Converge Solutions helps organizations streamline operations and achieve their goals through custom software development, IT consulting, cloud solutions, and digital transformation.",
  keywords: [
    "custom software development",
    "IT consulting",
    "cloud solutions",
    "digital transformation",
    "technology consultancy",
  ],
  // Served from public/. The scaffold's app/favicon.ico was removed — an icon
  // in app/ takes precedence over public/, so leaving it there would have kept
  // serving the Next.js default no matter what public/favicon.ico contained.
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/logo-icon.svg", type: "image/svg+xml" },
    ],
    apple: "/logo-icon-png.png",
  },
  openGraph: {
    type: "website",
    siteName: "Converge Solutions",
    title: "Converge Solutions Technology That Moves Business Forward",
    description:
      "Custom software, IT consulting, cloud solutions, and digital transformation for ambitious organizations.",
    url: SITE_URL,
    images: [{ url: "/logo-icon-png.png", width: 512, height: 512 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Converge Solutions",
    description:
      "Custom software, IT consulting, cloud solutions, and digital transformation.",
    images: ["/logo-icon-png.png"],
  },
  robots: { index: true, follow: true },
};

const RootLayout = async ({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) => {
  const global = await getGlobal();

  const orgJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: global.siteName,
    url: SITE_URL,
    email: global.email,
    telephone: global.phone,
    address: {
      "@type": "PostalAddress",
      streetAddress: global.address,
    },
    sameAs: [global.linkedinUrl, global.twitterUrl, global.githubUrl],
    description: global.footerText,
  };

  return (
    <html lang="en">
      <body
        className={`${body.variable} ${display.variable} ${mono.variable} font-sans antialiased`}
      >
        {/* An egg for anyone who still hits Ctrl+U. JSX comments are compiled
            away, so this has to be injected as raw markup to survive into the
            served HTML. Static string, no interpolation — nothing to escape. */}
        <div
          dangerouslySetInnerHTML={{
            __html: `<!--
    You viewed source. Genuinely, thank you.

    This site hides ten of these. Find them all and we will skip you
    past the first interview round: convergesolutions.com/hidden

    Passphrase: basecamp
-->`,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLdScript(orgJsonLd) }}
        />
        {/* In the layout, not the template: it must run once per hard load, not
            on every client-side navigation. */}
        <IntroLoader />
        <SmoothScroll />
        <ScrollProgress />
        <Cursor />
        <Analytics />
        <Header />
        <main>{children}</main>
        <Footer global={global} />
        <BackToTop />
        {/* Last, and intentionally: everything it renders is an overlay, and
            the terminal is code-split behind a keystroke. */}
        <EasterEggs />
      </body>
    </html>
  );
};

export default RootLayout;
