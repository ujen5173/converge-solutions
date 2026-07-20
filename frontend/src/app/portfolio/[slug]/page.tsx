import { ArrowLeft, ArrowRight, Quote } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { CountUp } from "@/components/motion/count-up";
import { Reveal } from "@/components/motion/reveal";
import { CtaBand } from "@/components/sections/cta-band";
import { PageHero } from "@/components/sections/page-hero";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getProjects } from "@/lib/content";

export const revalidate = 60;

type Params = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const projects = await getProjects();
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const project = (await getProjects()).find((p) => p.slug === slug);
  if (!project) return {};
  return {
    title: project.seo?.metaTitle ?? `${project.title} — ${project.client}`,
    description: project.seo?.metaDescription ?? project.summary,
  };
}

export default async function ProjectDetailPage({ params }: Params) {
  const { slug } = await params;
  const projects = await getProjects();
  const project = projects.find((p) => p.slug === slug);
  if (!project) notFound();

  const related = projects.filter((p) => p.slug !== slug).slice(0, 2);

  return (
    <>
      <PageHero
        eyebrow={`${project.client} · ${project.industry} · ${project.year}`}
        title={project.title}
        text={project.summary}
      >
        <Reveal delay={0.15} className="flex flex-wrap gap-2 mt-6">
          {project.tags.map((tag) => (
            <Badge key={tag} className="bg-white/10 text-white">
              {tag}
            </Badge>
          ))}
        </Reveal>
      </PageHero>

      {/* Results */}
      <section className="py-14 border-b">
        <div className="gap-8 grid grid-cols-1 sm:grid-cols-3 mx-auto px-4 sm:px-6 max-w-4xl">
          {project.results.map((stat, i) => (
            <Reveal key={stat.label} delay={i * 0.08} className="text-center">
              <p className="font-display font-bold text-4xl">
                <CountUp value={stat.value} className="text-gradient" />
              </p>
              <p className="mt-1.5 text-muted-foreground text-sm">
                {stat.label}
              </p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Challenge / solution */}
      <section className="py-20">
        <div className="mx-auto px-4 sm:px-6 max-w-3xl">
          <Reveal>
            <Link
              href="/portfolio"
              className="inline-flex items-center gap-1.5 font-medium text-primary text-sm"
            >
              <ArrowLeft className="size-4" /> All work
            </Link>
          </Reveal>
          <Reveal className="mt-10">
            <p className="font-display font-medium text-primary text-sm uppercase tracking-widest">
              01 / The Challenge
            </p>
            <p className="mt-4 text-muted-foreground text-lg leading-8">
              {project.challenge}
            </p>
          </Reveal>
          {project.approach && (
            <Reveal className="mt-12">
              <p className="font-display font-medium text-primary text-sm uppercase tracking-widest">
                02 / Our Approach
              </p>
              <h2 className="mt-2 font-display font-bold text-2xl tracking-tight">
                The thinking behind the build
              </h2>
              {project.approach.split("\n\n").map((para, i) => (
                <p
                  key={i}
                  className="mt-4 text-muted-foreground text-lg leading-8"
                >
                  {para}
                </p>
              ))}
            </Reveal>
          )}
          <Reveal className="mt-12">
            <p className="font-display font-medium text-primary text-sm uppercase tracking-widest">
              {project.approach ? "03" : "02"} / The Solution
            </p>
            <h2 className="mt-2 font-display font-bold text-2xl tracking-tight">
              What we built
            </h2>
            <p className="mt-4 text-muted-foreground text-lg leading-8">
              {project.solution}
            </p>
          </Reveal>

          {project.serviceSlug && (
            <Reveal className="mt-10">
              <Button asChild variant="outline">
                <Link href={`/services/${project.serviceSlug}`}>
                  Related service: {project.serviceName}
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
            </Reveal>
          )}

          {project.testimonialQuote && (
            <Reveal className="mt-14">
              <figure className="relative p-8 sm:p-10 rounded-2xl overflow-hidden text-white dark band-dark">
                <div
                  className="absolute inset-0 grid-overlay"
                  aria-hidden="true"
                />
                <div className="relative">
                  <Quote
                    className="size-7 text-electric/60"
                    aria-hidden="true"
                  />
                  <blockquote className="mt-4 font-medium text-xl leading-9">
                    “{project.testimonialQuote}”
                  </blockquote>
                  <figcaption className="mt-5 text-white/60 text-sm">
                    <span className="font-semibold text-white">
                      {project.testimonialAuthor}
                    </span>{" "}
                    {project.testimonialRole}
                  </figcaption>
                </div>
              </figure>
            </Reveal>
          )}
        </div>
      </section>

      {/* Related work */}
      {related.length > 0 && (
        <section className="bg-muted/50 py-20">
          <div className="mx-auto px-4 sm:px-6 max-w-6xl">
            <h2 className="mb-8 font-display font-bold text-2xl tracking-tight">
              More client work
            </h2>
            <div className="gap-6 grid md:grid-cols-2">
              {related.map((p) => (
                <Reveal key={p.slug}>
                  <Link
                    href={`/portfolio/${p.slug}`}
                    className="group flex justify-between items-center bg-card hover:shadow-md p-6 border hover:border-primary/40 rounded-xl transition-all"
                  >
                    <div>
                      <p className="text-muted-foreground text-xs">
                        {p.client} · {p.industry}
                      </p>
                      <h3 className="mt-1 font-display font-semibold">
                        {p.title}
                      </h3>
                    </div>
                    <ArrowRight className="size-5 text-primary transition-transform group-hover:translate-x-1 shrink-0" />
                  </Link>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      <CtaBand />
    </>
  );
}
