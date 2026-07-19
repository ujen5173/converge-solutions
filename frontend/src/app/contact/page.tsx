import { Clock, Mail, MapPin, Phone } from "lucide-react";
import type { Metadata } from "next";

import { Reveal } from "@/components/motion/reveal";
import { ContactForm } from "@/components/sections/contact-form";
import { PageHero } from "@/components/sections/page-hero";
import { getGlobal, getTestimonials } from "@/lib/content";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Get in touch with Converge Solutions tell us about your project and we'll respond within one business day.",
};

export default async function ContactPage() {
  const [global, testimonials] = await Promise.all([
    getGlobal(),
    getTestimonials(),
  ]);
  const quote = testimonials[0];

  const details = [
    {
      icon: Mail,
      label: "Email",
      value: global.email,
      href: `mailto:${global.email}`,
    },
    {
      icon: Phone,
      label: "Phone",
      value: global.phone,
      href: `tel:${global.phone.replace(/[^+\d]/g, "")}`,
    },
    { icon: MapPin, label: "Office", value: global.address },
    { icon: Clock, label: "Hours", value: "Sun–Fri, 9am–6pm NPT" },
  ];

  return (
    <>
      <PageHero
        eyebrow="Contact"
        title="Your next project starts here"
        text="Tell us where your business needs to go. We'll respond within one business day with questions, ideas, and an honest read on how we can help."
      />

      <section className="py-20">
        <div className="gap-12 grid lg:grid-cols-[1fr_1.2fr] mx-auto px-4 sm:px-6 max-w-6xl">
          <div>
            <Reveal>
              <h2 className="font-display font-bold text-2xl tracking-tight">
                Reach us directly
              </h2>
              <ul className="space-y-5 mt-6">
                {details.map((d) => (
                  <li key={d.label} className="flex items-start gap-4">
                    <span className="inline-flex justify-center items-center bg-primary/10 rounded-lg size-10 text-primary shrink-0">
                      <d.icon className="size-4.5" />
                    </span>
                    <div>
                      <p className="font-medium text-muted-foreground text-sm">
                        {d.label}
                      </p>
                      {d.href ? (
                        <a
                          href={d.href}
                          className="font-medium hover:text-primary transition-colors"
                        >
                          {d.value}
                        </a>
                      ) : (
                        <p className="font-medium">{d.value}</p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </Reveal>

            <Reveal
              delay={0.1}
              className="mt-8 border rounded-xl overflow-hidden"
            >
              <iframe
                src={global.mapEmbedUrl}
                title="Converge Solutions office location"
                className="w-full h-64"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </Reveal>

            {quote && (
              <Reveal delay={0.15} className="mt-8">
                <blockquote className="bg-muted/50 p-5 border-primary border-l-2 rounded-xl text-muted-foreground text-sm italic leading-6">
                  “{quote.quote}”
                  <footer className="mt-3 font-medium text-foreground not-italic">
                    {quote.authorName} {quote.authorRole}, {quote.company}
                  </footer>
                </blockquote>
              </Reveal>
            )}
          </div>

          <Reveal delay={0.05}>
            <div className="bg-card p-6 sm:p-8 border rounded-2xl">
              <h2 className="font-display font-bold text-2xl tracking-tight">
                Send us a message
              </h2>
              <p className="mt-2 mb-6 text-muted-foreground text-sm">
                Fields marked <span className="text-primary">*</span> are
                required.
              </p>
              <ContactForm />
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
