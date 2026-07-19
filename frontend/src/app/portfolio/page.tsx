import type { Metadata } from "next";
import Link from "next/link";

import { Reveal } from "@/components/motion/reveal";
import { ProjectCard } from "@/components/sections/cards";
import { CtaBand } from "@/components/sections/cta-band";
import { PageHero } from "@/components/sections/page-hero";
import { getProjects, getServices } from "@/lib/content";
import { cn } from "@/lib/utils";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Portfolio",
  description:
    "Client success stories from Converge Solutions measurable results across logistics, healthcare, retail, finance, manufacturing, and energy.",
};

type SearchParams = { searchParams: Promise<{ service?: string }> };

export default async function PortfolioPage({ searchParams }: SearchParams) {
  const [{ service }, projects, services] = await Promise.all([
    searchParams,
    getProjects(),
    getServices(),
  ]);

  const active = services.find((s) => s.slug === service)?.slug;
  const visible = active
    ? projects.filter((p) => p.serviceSlug === active)
    : projects;

  return (
    <>
      <PageHero
        eyebrow="Portfolio"
        title="Work that moved the needle"
        text="Every engagement here shipped, scaled, and produced results our clients can put a number on. Explore the stories behind them."
        showCtas
      />

      <section className="py-20">
        <div className="mx-auto px-4 sm:px-6 max-w-6xl">
          <Reveal className="flex flex-wrap gap-2 mb-10">
            <Link
              href="/portfolio"
              className={cn(
                "px-4 py-1.5 border rounded-full font-medium text-sm transition-colors",
                !active
                  ? "border-primary bg-primary text-white"
                  : "hover:border-primary/50",
              )}
            >
              All work ({projects.length})
            </Link>
            {services.map((s) => {
              const count = projects.filter(
                (p) => p.serviceSlug === s.slug,
              ).length;
              if (count === 0) return null;
              return (
                <Link
                  key={s.slug}
                  href={`/portfolio?service=${s.slug}`}
                  className={cn(
                    "px-4 py-1.5 border rounded-full font-medium text-sm transition-colors",
                    active === s.slug
                      ? "border-primary bg-primary text-white"
                      : "hover:border-primary/50",
                  )}
                >
                  {s.name} ({count})
                </Link>
              );
            })}
          </Reveal>

          <div className="gap-6 grid md:grid-cols-2 lg:grid-cols-3">
            {visible.map((project, i) => (
              <Reveal key={project.slug} delay={i * 0.06} className="h-full">
                <ProjectCard project={project} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <CtaBand
        title="Your project could be next"
        text="The best case studies start with a hard problem. Bring us yours."
      />
    </>
  );
}
