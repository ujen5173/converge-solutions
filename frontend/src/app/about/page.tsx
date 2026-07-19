import type { Metadata } from "next";

import { Icon } from "@/components/icon";
import { CountUp } from "@/components/motion/count-up";
import { Reveal } from "@/components/motion/reveal";
import { CtaBand } from "@/components/sections/cta-band";
import { PageHero } from "@/components/sections/page-hero";
import { SectionHeading } from "@/components/sections/section-heading";
import { getAboutPage } from "@/lib/content";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Converge Solutions is a team of 40+ engineers, designers, and consultants delivering technology outcomes with radical transparency since 2014.",
};

function initials(name: string) {
  return name
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("");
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
          <div className="gap-12 grid lg:grid-cols-[1.4fr_1fr]">
            <Reveal>
              {about.storyText.split("\n\n").map((para, i) => (
                <p key={i} className="mb-5 text-muted-foreground leading-8">
                  {para}
                </p>
              ))}
            </Reveal>
            <div className="content-start gap-6 grid grid-cols-2">
              {about.stats.map((stat, i) => (
                <Reveal key={stat.label} delay={i * 0.08}>
                  <div className="bg-card p-6 border rounded-xl">
                    <p className="font-display font-bold text-3xl">
                      <CountUp value={stat.value} className="text-gradient" />
                    </p>
                    <p className="mt-1.5 text-muted-foreground text-sm">
                      {stat.label}
                    </p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="bg-muted/50 py-20">
        <div className="mx-auto px-4 sm:px-6 max-w-6xl">
          <SectionHeading
            index="02"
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
            index="03"
            eyebrow="Leadership"
            title="The people accountable to you"
            intro="Senior leadership stays close to every engagement no handoffs to a bench you never met."
          />
          <div className="gap-6 grid sm:grid-cols-2 lg:grid-cols-4">
            {about.team.map((member, i) => (
              <Reveal key={member.name} delay={i * 0.08} className="h-full">
                <div className="bg-card p-6 border rounded-xl h-full text-center">
                  <span className="flex justify-center items-center mx-auto rounded-full size-20 font-display font-bold text-white text-xl dark band-dark">
                    {initials(member.name)}
                  </span>
                  <h3 className="mt-4 font-display font-semibold">
                    {member.name}
                  </h3>
                  <p className="mt-0.5 font-medium text-primary text-sm">
                    {member.role}
                  </p>
                  <p className="mt-3 text-muted-foreground text-sm leading-6">
                    {member.bio}
                  </p>
                </div>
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
