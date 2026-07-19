import { Quote } from "lucide-react";
import type { Metadata } from "next";

import { CountUp } from "@/components/motion/count-up";
import { Reveal } from "@/components/motion/reveal";
import { CtaBand } from "@/components/sections/cta-band";
import { LogoStrip } from "@/components/sections/logo-strip";
import { PageHero } from "@/components/sections/page-hero";
import { SectionHeading } from "@/components/sections/section-heading";
import { TestimonialWall } from "@/components/sections/testimonial-wall";
import { CtaWave } from "@/components/three/cta-wave";
import { getHomepage, getTestimonials } from "@/lib/content";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Testimonials",
  description:
    "What clients say about working with Converge Solutions in their own words.",
};

export default async function TestimonialsPage() {
  const [testimonials, home] = await Promise.all([
    getTestimonials(),
    getHomepage(),
  ]);
  const [spotlight, ...wall] = testimonials;

  return (
    <>
      <PageHero
        eyebrow="Testimonials"
        title="In our clients' words"
        text="98% of our clients continue working with us year over year. Here's why, straight from the people who hired us."
      />

      {/* Spotlight quote */}
      {spotlight && (
        <section className="py-20">
          <div className="mx-auto px-4 sm:px-6 max-w-6xl">
            <Reveal variant="scale">
              <figure className="relative p-10 sm:p-16 rounded-3xl overflow-hidden text-white dark band-dark">
                <div
                  className="absolute inset-0 grid-overlay"
                  aria-hidden="true"
                />
                <CtaWave className="opacity-50" />
                <div className="relative mx-auto max-w-3xl text-center">
                  <Quote
                    className="mx-auto size-10 text-electric/70"
                    aria-hidden="true"
                  />
                  <blockquote className="mt-6 font-display font-semibold text-2xl sm:text-3xl text-balance leading-snug">
                    “{spotlight.quote}”
                  </blockquote>
                  <figcaption className="mt-8">
                    <p className="font-display font-semibold">
                      {spotlight.authorName}
                    </p>
                    <p className="mt-1 text-white/60 text-sm">
                      {spotlight.authorRole}, {spotlight.company}
                    </p>
                  </figcaption>
                </div>
              </figure>
            </Reveal>
          </div>
        </section>
      )}

      {/* Proof in numbers */}
      <section className="bg-muted/50 py-14 border-y">
        <div className="gap-8 grid grid-cols-2 lg:grid-cols-4 mx-auto px-4 sm:px-6 max-w-5xl">
          {home.stats.map((stat, i) => (
            <Reveal
              key={stat.label}
              delay={i * 0.07}
              variant="scale"
              className="text-center"
            >
              <p className="font-display font-bold text-3xl sm:text-4xl">
                <CountUp value={stat.value} className="text-gradient" />
              </p>
              <p className="mt-1.5 text-muted-foreground text-sm">
                {stat.label}
              </p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Quote wall */}
      <section className="py-20">
        <div className="mx-auto px-4 sm:px-6 max-w-6xl">
          <SectionHeading
            index="01"
            eyebrow="The Wall"
            title="Every quote here shipped something real"
            intro="Banking kiosks, patient portals, fleet platforms, gym turnstiles behind each of these lines is a system running in production today."
          />
          <TestimonialWall testimonials={wall} />
        </div>
      </section>

      <LogoStrip label="The teams behind these quotes" />

      <CtaBand
        title="Become our next reference"
        text="Every quote on this page started with a first conversation. Have yours with us this week."
      />
    </>
  );
}
