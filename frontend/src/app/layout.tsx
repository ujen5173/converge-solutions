import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";

import { Analytics } from "@/components/analytics/posthog-provider";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { BackToTop } from "@/components/motion/back-to-top";
import { Cursor } from "@/components/motion/cursor";
import { ScrollProgress } from "@/components/motion/scroll-progress";
import { SmoothScroll } from "@/components/motion/smooth-scroll";
import { getGlobal } from "@/lib/content";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  display: "swap",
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
  openGraph: {
    type: "website",
    siteName: "Converge Solutions",
    title: "Converge Solutions Technology That Moves Business Forward",
    description:
      "Custom software, IT consulting, cloud solutions, and digital transformation for ambitious organizations.",
    url: SITE_URL,
  },
  twitter: {
    card: "summary_large_image",
    title: "Converge Solutions",
    description:
      "Custom software, IT consulting, cloud solutions, and digital transformation.",
  },
  robots: { index: true, follow: true },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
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
        className={`${inter.variable} ${spaceGrotesk.variable} font-sans antialiased`}
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
        />
        <SmoothScroll />
        <ScrollProgress />
        <Cursor />
        <Analytics />
        <Header />
        <main>{children}</main>
        <Footer global={global} />
        <BackToTop />
      </body>
    </html>
  );
}
