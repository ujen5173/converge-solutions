import { Mail, MapPin, Phone } from "lucide-react";
import Link from "next/link";

import Logo from "@/components/logo";
import type { GlobalContent } from "@/lib/types";

/* Brand icons were removed from lucide minimal inline SVGs instead. */
const LinkedinIcon = ({ className }: { className?: string }) => {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zM7.12 20.45H3.56V9h3.56v11.45z" />
    </svg>
  );
};

const XIcon = ({ className }: { className?: string }) => {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.66l-5.21-6.82-5.97 6.82H1.67l7.73-8.84L1.25 2.25h6.83l4.71 6.23 5.45-6.23zm-1.16 17.52h1.83L7.08 4.13H5.12l11.96 15.64z" />
    </svg>
  );
};

const GithubIcon = ({ className }: { className?: string }) => {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.55v-2.17c-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.19 1.76 1.19 1.03 1.75 2.69 1.25 3.34.95.1-.74.4-1.25.72-1.53-2.55-.29-5.23-1.28-5.23-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11.1 11.1 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.38-5.25 5.67.41.35.77 1.05.77 2.12v3.15c0 .3.21.66.8.55A10.52 10.52 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z" />
    </svg>
  );
};

const SERVICES = [
  {
    href: "/services/custom-software-development",
    label: "Custom Software Development",
  },
  { href: "/services/it-consulting", label: "IT Consulting" },
  { href: "/services/cloud-solutions", label: "Cloud Solutions" },
  { href: "/services/digital-transformation", label: "Digital Transformation" },
];

const COMPANY = [
  { href: "/about", label: "About Us" },
  { href: "/portfolio", label: "Portfolio" },
  { href: "/blog", label: "Blog" },
  { href: "/careers", label: "Careers" },
  { href: "/testimonials", label: "Testimonials" },
  { href: "/faq", label: "FAQ" },
];

export const Footer = ({ global }: { global: GlobalContent }) => {
  return (
    <footer className="border-white/10 border-t text-white dark band-dark">
      <div className="mx-auto px-4 sm:px-6 py-16 max-w-6xl">
        <div className="gap-12 grid md:grid-cols-2 lg:grid-cols-4">
          <div className="lg:pr-6">
            <Link href="/" aria-label="Converge Solutions home">
              <Logo />
            </Link>
            <p className="mt-4 text-white/60 text-sm leading-6">
              {global.footerText}
            </p>
            <div className="flex gap-3 mt-5">
              {[
                {
                  href: global.linkedinUrl,
                  icon: LinkedinIcon,
                  label: "LinkedIn",
                },
                { href: global.twitterUrl, icon: XIcon, label: "Twitter / X" },
                { href: global.githubUrl, icon: GithubIcon, label: "GitHub" },
              ].map(({ href, icon: SocialIcon, label }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="p-2 border border-white/10 hover:border-white/25 rounded-md text-white/60 hover:text-white transition-colors"
                >
                  <SocialIcon className="size-4" />
                </a>
              ))}
            </div>
          </div>

          <div>
            <h3 className="font-display font-semibold text-white/50 text-sm uppercase tracking-wider">
              Services
            </h3>
            <ul className="space-y-2.5 mt-4">
              {SERVICES.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-white/70 hover:text-white text-sm transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-display font-semibold text-white/50 text-sm uppercase tracking-wider">
              Company
            </h3>
            <ul className="space-y-2.5 mt-4">
              {COMPANY.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-white/70 hover:text-white text-sm transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-display font-semibold text-white/50 text-sm uppercase tracking-wider">
              Contact
            </h3>
            <ul className="space-y-3 mt-4 text-white/70 text-sm">
              <li className="flex items-start gap-2.5">
                <Mail className="mt-0.5 size-4 text-white/40 shrink-0" />
                <a
                  href={`mailto:${global.email}`}
                  className="hover:text-white transition-colors"
                >
                  {global.email}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <Phone className="mt-0.5 size-4 text-white/40 shrink-0" />
                <a
                  href={`tel:${global.phone.replace(/[^+\d]/g, "")}`}
                  className="hover:text-white transition-colors"
                >
                  {global.phone}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 size-4 text-white/40 shrink-0" />
                <span>{global.address}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex sm:flex-row flex-col justify-between items-center gap-4 mt-14 pt-6 border-white/10 border-t text-white/45 text-xs">
          <p>
            © {new Date().getFullYear()} {global.siteName}. All rights reserved.
          </p>
          <div className="flex items-center gap-6">
            {/* The hunt's only signposted entrance. Deliberately understated —
                it should read as a reward for looking, not as a promotion. */}
            <Link
              href="/hidden"
              className="font-mono text-white/35 hover:text-white/80 transition-colors"
            >
              🥚 10 hidden things
            </Link>
            <Link href="/privacy-policy" className="hover:text-white/80">
              Privacy Policy
            </Link>
            <Link href="/terms-of-service" className="hover:text-white/80">
              Terms of Service
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
