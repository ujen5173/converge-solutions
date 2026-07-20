import type { Metadata } from "next";

import { Icon } from "@/components/icon";
import { CountUp } from "@/components/motion/count-up";
import { Reveal } from "@/components/motion/reveal";
import { TiltCard } from "@/components/motion/tilt-card";
import { CtaBand } from "@/components/sections/cta-band";
import { MilestoneTimeline } from "@/components/sections/milestone-timeline";
import { PageHero } from "@/components/sections/page-hero";
import { SectionHeading } from "@/components/sections/section-heading";
import { TeamCard } from "@/components/sections/team-card";
import { AboutGlobe } from "@/components/three/about-globe";
import { getAboutPage } from "@/lib/content";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const { seo } = await getAboutPage();
  return {
    title: seo?.metaTitle ?? "About Us",
    description:
      seo?.metaDescription ??
      "Converge Solutions is a team of 40+ engineers, designers, and consultants delivering technology outcomes with radical transparency since 2014.",
  };
}

export default async function AboutPage() {
  const about = await getAboutPage();

  return (
    <>
      <PageHero
        eyebrow="About Us"
        title={about.heroTitle}
        text={about.heroText}
        showCtas
      />

      {/* Story + stats */}
      <section className="py-20">
        <div className="mx-auto px-4 sm:px-6 max-w-6xl">
          <SectionHeading
            index="01"
            eyebrow="Our Story"
            title={about.storyTitle}
          />
          <div className="items-start gap-12 grid lg:grid-cols-[1.4fr_1fr]">
            <Reveal>
              {about.storyText.split("\n\n").map((para, i) => (
                <p key={i} className="mb-5 text-muted-foreground leading-8">
                  {para}
                </p>
              ))}
            </Reveal>
            {/* Stats float alongside the story and stick as it scrolls past */}
            <div className="lg:top-28 lg:sticky content-start gap-5 grid grid-cols-2 lg:ml-auto lg:max-w-sm">
              {about.stats.map((stat, i) => (
                <Reveal key={stat.label} delay={i * 0.08} variant="right">
                  <TiltCard>
                    <div className="bg-card hover:shadow-lg p-6 border hover:border-primary/40 rounded-xl transition-all duration-300">
                      <p className="font-display font-bold text-3xl">
                        <CountUp value={stat.value} className="text-gradient" />
                      </p>
                      <p className="mt-1.5 text-muted-foreground text-sm">
                        {stat.label}
                      </p>
                    </div>
                  </TiltCard>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Global reach */}
      <section className="relative overflow-hidden py-24 text-white dark band-dark">
        <div className="absolute inset-0 grid-overlay" aria-hidden="true" />
        <div className="relative items-center gap-12 grid lg:grid-cols-2 mx-auto px-4 sm:px-6 max-w-6xl">
          <Reveal variant="left">
            <p className="font-medium text-white/60 text-xs uppercase tracking-widest">
              Global Reach
            </p>
            <h2 className="mt-3 font-display font-bold text-3xl sm:text-4xl text-balance tracking-tight">
              {about.globalTitle}
            </h2>
            <p className="mt-5 text-white/70 leading-8">{about.globalText}</p>
          </Reveal>
          <Reveal variant="scale" delay={0.1}>
            <AboutGlobe className="mx-auto w-full max-w-lg" />
          </Reveal>
        </div>
      </section>

      {/* Milestones */}
      <section className="py-24">
        <div className="mx-auto px-4 sm:px-6 max-w-5xl">
          <SectionHeading
            index="02"
            eyebrow="Milestones"
            title={about.milestonesTitle}
            align="center"
          />
          <MilestoneTimeline milestones={about.milestones} />
        </div>
      </section>

      {/* Values */}
      <section className="bg-muted/50 py-20">
        <div className="mx-auto px-4 sm:px-6 max-w-6xl">
          <SectionHeading
            index="03"
            eyebrow="Values"
            title={about.valuesTitle}
            align="center"
          />
          <div className="gap-6 grid sm:grid-cols-2 lg:grid-cols-3">
            {about.values.map((value, i) => (
              <Reveal key={value.title} delay={i * 0.06} className="h-full">
                <div className="bg-card p-6 border rounded-xl h-full">
                  <span className="inline-flex justify-center items-center bg-primary/10 rounded-lg size-10 text-primary">
                    <Icon name={value.icon} className="size-5" />
                  </span>
                  <h3 className="mt-4 font-display font-semibold">
                    {value.title}
                  </h3>
                  <p className="mt-2 text-muted-foreground text-sm leading-6">
                    {value.description}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Team */}
      <section className="py-20">
        <div className="mx-auto px-4 sm:px-6 max-w-6xl">
          <SectionHeading
            index="04"
            eyebrow="Leadership"
            title="The people accountable to you"
            intro="Senior leadership stays close to every engagement no handoffs to a bench you never met."
          />
          <div className="gap-6 grid sm:grid-cols-2 lg:grid-cols-4">
            {about.team.map((member, i) => (
              <Reveal key={member.name} delay={i * 0.08} className="h-full">
                <TeamCard member={member} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <CtaBand
        title="Let's build a partnership"
        text="The best way to understand how we work is to work with us. Start with a conversation no pitch decks, just honest advice."
      />
    </>
  );
}
