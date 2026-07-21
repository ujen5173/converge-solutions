import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";

import { Check } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Icon } from "@/components/icon";
import { CountUp } from "@/components/motion/count-up";
import { Magnetic } from "@/components/motion/magnetic";
import { Reveal } from "@/components/motion/reveal";
import { CtaBand } from "@/components/sections/cta-band";
import { FaqAccordion } from "@/components/sections/faq-accordion";
import { PageHero } from "@/components/sections/page-hero";
import { ProcessSteps } from "@/components/sections/process-steps";
import { SectionHeading } from "@/components/sections/section-heading";
import { getServices } from "@/lib/content";

export const revalidate = 60;

type Params = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const services = await getServices();
  return services.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const service = (await getServices()).find((s) => s.slug === slug);
  if (!service) return {};
  return {
    title: service.seo?.metaTitle ?? service.name,
    description: service.seo?.metaDescription ?? service.excerpt,
  };
}

const ANCHORS = [
  { id: "overview", label: "Overview" },
  { id: "process", label: "Process" },
  { id: "case-study", label: "Case Study" },
  { id: "faq", label: "FAQ" },
];

const ServiceDetailPage = async ({ params }: Params) => {
  const { slug } = await params;
  const services = await getServices();
  const service = services.find((s) => s.slug === slug);
  if (!service) notFound();

  const related = services.filter((s) => s.slug !== slug).slice(0, 3);

  return (
    <>
      <PageHero
        eyebrow={service.tagline}
        title={service.name}
        text={service.excerpt}
      >
        <Reveal delay={0.15} className="mt-8 flex flex-wrap items-center gap-6">
          <div className="flex flex-wrap gap-4">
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
                className="border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white"
              >
                <Link href="/contact">Talk to an Expert</Link>
              </Button>
            </Magnetic>
          </div>
          <nav className="flex flex-wrap gap-4" aria-label="Page sections">
            {ANCHORS.map((a, i) => (
              <a
                key={a.id}
                href={`#${a.id}`}
                className="font-display text-sm text-white/60 transition-colors hover:text-white"
              >
                <span className="mr-1 text-electric/80">
                  {String(i + 1).padStart(2, "0")}/
                </span>
                {a.label}
              </a>
            ))}
          </nav>
        </Reveal>
      </PageHero>

      <section id="overview" className="scroll-mt-24 py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <SectionHeading
            index="01"
            eyebrow="Overview"
            title={service.tagline}
          />
          <div className="grid gap-12 lg:grid-cols-[1.1fr_1fr]">
            <Reveal>
              {service.overview.split("\n\n").map((para, i) => (
                <p
                  key={i}
                  className="mb-5 text-lg leading-8 text-muted-foreground"
                >
                  {para}
                </p>
              ))}
              {service.offerings?.length > 0 && (
                <div className="mt-8 rounded-xl border bg-muted/40 p-6">
                  <h3 className="font-display text-sm font-semibold tracking-widest text-primary uppercase">
                    What&apos;s included
                  </h3>
                  <ul className="mt-4 grid gap-2.5 sm:grid-cols-1">
                    {service.offerings.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <Check className="mt-1 size-4 shrink-0 text-primary" />
                        <span className="text-sm leading-6">{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Reveal>
            <div className="grid content-start gap-4 sm:grid-cols-2">
              {service.benefits.map((benefit, i) => (
                <Reveal key={benefit.title} delay={i * 0.05}>
                  <div className="h-full rounded-xl border bg-card p-5">
                    <Icon name={benefit.icon} className="size-5 text-primary" />
                    <h3 className="mt-3 font-display text-sm font-semibold">
                      {benefit.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
                      {benefit.description}
                    </p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="process" className="scroll-mt-24 bg-muted/50 py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <SectionHeading
            index="02"
            eyebrow="Process"
            title="How this engagement runs"
            align="center"
          />
          <ProcessSteps steps={service.processSteps} />
        </div>
      </section>

      <section id="case-study" className="scroll-mt-24 py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <SectionHeading
            index="03"
            eyebrow="Case Study"
            title={service.caseStudyTitle}
          />
          <Reveal>
            <div className="dark band-dark relative overflow-hidden rounded-2xl p-8 text-white sm:p-12">
              <div
                className="grid-overlay absolute inset-0"
                aria-hidden="true"
              />
              <div className="relative grid gap-10 lg:grid-cols-[1.3fr_1fr]">
                <p className="text-lg leading-8 text-white/80">
                  {service.caseStudySummary}
                </p>
                <div className="grid grid-cols-3 gap-6 lg:content-center">
                  {service.caseStudyResults.map((stat) => (
                    <div key={stat.label}>
                      <p className="font-display text-3xl font-bold">
                        <CountUp value={stat.value} className="text-gradient" />
                      </p>
                      <p className="mt-1 text-xs text-white/60">{stat.label}</p>
                    </div>
                  ))}
                </div>
              </div>
              <Button
                asChild
                variant="link"
                className="relative mt-6 px-0 text-electric"
              >
                <Link href="/portfolio">
                  See more client work
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
            </div>
          </Reveal>
        </div>
      </section>

      <section id="faq" className="scroll-mt-24 bg-muted/50 py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <SectionHeading
            index="04"
            eyebrow="FAQ"
            title="Frequently asked questions"
            align="center"
          />
          <Reveal>
            <FaqAccordion faqs={service.faqs} />
          </Reveal>
        </div>
      </section>

      <section className="py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <SectionHeading
            eyebrow="Related Services"
            title="Explore other practices"
          />
          <div className="grid gap-6 md:grid-cols-3">
            {related.map((s, i) => (
              <Reveal key={s.slug} delay={i * 0.06} className="h-full">
                <Link
                  href={`/services/${s.slug}`}
                  className="group block h-full"
                >
                  <Card className="h-full transition-all duration-300 group-hover:-translate-y-1 group-hover:border-primary/40 group-hover:shadow-lg">
                    <CardContent className="p-6">
                      <Icon name={s.icon} className="size-5 text-primary" />
                      <h3 className="mt-3 font-display font-semibold">
                        {s.name}
                      </h3>
                      <p className="mt-2 text-sm leading-6 text-muted-foreground">
                        {s.excerpt}
                      </p>
                      <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-primary">
                        Learn more
                        <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </CardContent>
                  </Card>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <CtaBand
        title="Move forward with confidence"
        text={`Ready to see what ${service.name.toLowerCase()} can do for your business? Let's have a conversation.`}
      />
    </>
  );
};

export default ServiceDetailPage;
