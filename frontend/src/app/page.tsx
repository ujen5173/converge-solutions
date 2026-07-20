import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { Icon } from "@/components/icon";
import { CountUp } from "@/components/motion/count-up";
import { HeroTitle } from "@/components/motion/hero-title";
import { Magnetic } from "@/components/motion/magnetic";
import { Reveal } from "@/components/motion/reveal";
import { TiltCard } from "@/components/motion/tilt-card";
import { ArticleCard, ProjectCard } from "@/components/sections/cards";
import { CtaBand } from "@/components/sections/cta-band";
import { FaqAccordion } from "@/components/sections/faq-accordion";
import { LogoStrip } from "@/components/sections/logo-strip";
import { ProcessSteps } from "@/components/sections/process-steps";
import { SectionHeading } from "@/components/sections/section-heading";
import { ServicesShowcase } from "@/components/sections/services-showcase";
import { StatsBand } from "@/components/sections/stats-band";
import { TechExplorer } from "@/components/sections/tech-explorer";
import { TestimonialCarousel } from "@/components/sections/testimonial-carousel";
import { HeroVisual } from "@/components/three/hero-visual";
import { Button } from "@/components/ui/button";
import {
  getArticles,
  getFaqItems,
  getHomepage,
  getProjects,
  getServices,
  getTestimonials,
} from "@/lib/content";

export const revalidate = 60;

export default async function HomePage() {
  const [home, services, projects, articles, testimonials, faqs] =
    await Promise.all([
      getHomepage(),
      getServices(),
      getProjects(),
      getArticles(),
      getTestimonials(),
      getFaqItems(),
    ]);

  const featuredProjects = projects.filter((p) => p.featured).slice(0, 3);
  const recentArticles = articles.slice(0, 3);
  const teaserFaqs = faqs.slice(0, 4);

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden text-white dark band-dark">
        <div className="absolute inset-0 grid-overlay" aria-hidden="true" />
        {/* Full-bleed at every size so the entire hero responds to the cursor;
            the scene offsets itself right on desktop to clear the copy. */}
        <HeroVisual className="absolute inset-0 opacity-40 lg:opacity-80 w-full" />
        {/* Scrim keeps the copy legible without blocking the canvas */}
        <div
          className="absolute inset-0 bg-linear-to-b lg:bg-linear-to-r from-navy-950 via-navy-950/70 lg:via-navy-950/60 to-transparent lg:to-transparent pointer-events-none"
          aria-hidden="true"
        />
        <div className="relative flex flex-col justify-center mx-auto px-4 sm:px-6 pt-24 pb-16 max-w-6xl min-h-[92vh]">
          <Reveal className="max-w-2xl">
            <p className="inline-flex items-center bg-white/5 mb-5 px-4 py-1.5 border border-white/15 rounded-full font-medium text-white/80 text-xs tracking-wide">
              {home.heroEyebrow}
            </p>
            <HeroTitle
              title={home.heroTitle}
              className="font-display font-bold text-4xl sm:text-6xl text-balance leading-tight tracking-tight"
            />
            <p className="mt-6 max-w-xl text-white/70 text-lg leading-8">
              {home.heroSubtitle}
            </p>
            <div className="flex flex-wrap gap-4 mt-9">
              <Magnetic>
                <Button asChild size="lg" className="shadow-glow">
                  <Link href="/contact">
                    Book a Demo
                    <ArrowRight className="size-4" />
                  </Link>
                </Button>
              </Magnetic>
              <Magnetic>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="bg-transparent hover:bg-white/10 border-white/20 text-white hover:text-white"
                >
                  <Link href="/contact">Talk to an Expert</Link>
                </Button>
              </Magnetic>
            </div>
          </Reveal>
          <Reveal
            delay={0.25}
            className="gap-6 grid grid-cols-2 sm:grid-cols-4 mt-16 max-w-xl"
          >
            {home.stats.map((stat) => (
              <div key={stat.label}>
                <p className="font-display font-bold text-2xl">
                  <CountUp value={stat.value} />
                </p>
                <p className="mt-1 text-white/55 text-xs">{stat.label}</p>
              </div>
            ))}
          </Reveal>
        </div>
      </section>

      <LogoStrip />

      {/* Mission */}
      <section className="py-24">
        <div className="items-start gap-10 grid lg:grid-cols-2 mx-auto px-4 sm:px-6 max-w-6xl">
          <SectionHeading
            index="01"
            eyebrow="Our Mission"
            title={home.missionTitle}
            variant="left"
            className="mb-0"
          />
          <Reveal delay={0.1} variant="right">
            <p className="text-muted-foreground text-lg leading-8">
              {home.missionText}
            </p>
            <Button asChild variant="link" className="mt-4 px-0">
              <Link href="/about">
                More about Converge
                <ArrowRight className="size-4" />
              </Link>
            </Button>
          </Reveal>
        </div>
      </section>

      {/* Services pinned horizontal showcase on desktop */}
      <ServicesShowcase services={services} />

      {/* Industries */}
      <section className="py-24">
        <div className="mx-auto px-4 sm:px-6 max-w-6xl">
          <SectionHeading
            index="03"
            eyebrow="Industries"
            title={home.industriesTitle}
            intro="Domain depth changes what's possible. These are the industries where we've shipped repeatedly and know where the bodies are buried."
          />
          <div className="gap-6 grid sm:grid-cols-2 lg:grid-cols-3">
            {home.industries.map((industry, i) => (
              <Reveal key={industry.title} delay={i * 0.06} className="h-full">
                <TiltCard>
                  <div className="bg-card hover:shadow-lg p-6 border hover:border-primary/40 rounded-xl h-full transition-all duration-300">
                    <span className="inline-flex justify-center items-center bg-primary/10 rounded-lg size-10 text-primary">
                      <Icon name={industry.icon} className="size-5" />
                    </span>
                    <h3 className="mt-4 font-display font-semibold">
                      {industry.title}
                    </h3>
                    <p className="mt-2 text-muted-foreground text-sm leading-6">
                      {industry.description}
                    </p>
                  </div>
                </TiltCard>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Process */}
      <section className="bg-muted/50 py-24">
        <div className="mx-auto px-4 sm:px-6 max-w-6xl">
          <SectionHeading
            index="04"
            eyebrow="How We Work"
            title={home.processTitle}
            align="center"
          />
          <ProcessSteps steps={home.processSteps} />
        </div>
      </section>

      <StatsBand stats={home.stats} />

      <TechExplorer />

      {/* Why us */}
      <section className="py-24">
        <div className="mx-auto px-4 sm:px-6 max-w-6xl">
          <SectionHeading
            index="05"
            eyebrow="Why Converge"
            title={home.whyUsTitle}
          />
          <div className="gap-x-10 gap-y-10 grid sm:grid-cols-2 lg:grid-cols-3">
            {home.whyUs.map((item, i) => (
              <Reveal key={item.title} delay={i * 0.06} variant="scale">
                <span className="inline-flex justify-center items-center bg-primary/10 rounded-lg size-10 text-primary">
                  <Icon name={item.icon} className="size-5" />
                </span>
                <h3 className="mt-4 font-display font-semibold">
                  {item.title}
                </h3>
                <p className="mt-2 text-muted-foreground text-sm leading-6">
                  {item.description}
                </p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="bg-muted/50 py-24">
        <div className="mx-auto px-4 sm:px-6 max-w-6xl">
          <SectionHeading
            index="06"
            eyebrow="Testimonials"
            title="Hear it from our clients"
            align="center"
          />
          <Reveal>
            <TestimonialCarousel
              testimonials={testimonials.filter((t) => t.featured)}
            />
          </Reveal>
          <Reveal className="mt-10 text-center">
            <Button asChild variant="link">
              <Link href="/testimonials">
                All testimonials
                <ArrowRight className="size-4" />
              </Link>
            </Button>
          </Reveal>
        </div>
      </section>

      {/* Portfolio preview */}
      <section className="py-24">
        <div className="mx-auto px-4 sm:px-6 max-w-6xl">
          <SectionHeading
            index="07"
            eyebrow="Selected Work"
            title="Results our clients can measure"
            intro="A few recent engagements and the outcomes that made them worth writing about."
          />
          <div className="gap-6 grid md:grid-cols-3">
            {featuredProjects.map((project, i) => (
              <Reveal key={project.slug} delay={i * 0.08} className="h-full">
                <ProjectCard project={project} />
              </Reveal>
            ))}
          </div>
          <Reveal className="mt-10 text-center">
            <Button asChild variant="outline">
              <Link href="/portfolio">
                View Full Portfolio
                <ArrowRight className="size-4" />
              </Link>
            </Button>
          </Reveal>
        </div>
      </section>

      {/* Blog preview */}
      <section className="bg-muted/50 py-24">
        <div className="mx-auto px-4 sm:px-6 max-w-6xl">
          <SectionHeading
            index="08"
            eyebrow="Insights"
            title="Latest from the blog"
          />
          <div className="gap-6 grid md:grid-cols-3">
            {recentArticles.map((article, i) => (
              <Reveal key={article.slug} delay={i * 0.08} className="h-full">
                <ArticleCard article={article} />
              </Reveal>
            ))}
          </div>
          <Reveal className="mt-10 text-center">
            <Button asChild variant="outline">
              <Link href="/blog">
                All Articles
                <ArrowRight className="size-4" />
              </Link>
            </Button>
          </Reveal>
        </div>
      </section>

      {/* FAQ teaser */}
      <section className="py-24">
        <div className="mx-auto px-4 sm:px-6 max-w-3xl">
          <SectionHeading
            index="09"
            eyebrow="FAQ"
            title="Common questions"
            align="center"
          />
          <Reveal>
            <FaqAccordion faqs={teaserFaqs} />
          </Reveal>
          <Reveal className="mt-8 text-center">
            <Button asChild variant="link">
              <Link href="/faq">
                See all questions
                <ArrowRight className="size-4" />
              </Link>
            </Button>
          </Reveal>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
