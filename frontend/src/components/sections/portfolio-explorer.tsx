"use client";

import gsap from "gsap";
import { Search, X } from "lucide-react";
import { useLayoutEffect, useMemo, useRef, useState } from "react";

import { ProjectCard } from "@/components/sections/cards";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Project, Service } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * Instant client-side portfolio filtering: keyword search plus service and
 * industry pills. Replaces the old `?service=` link filtering, which forced a
 * full navigation (and kept the route dynamic) on every click. Results
 * re-stagger in on each change so filtering feels physical.
 */
export const PortfolioExplorer = ({
  projects,
  services,
}: {
  projects: Project[];
  services: Service[];
}) => {
  const [query, setQuery] = useState("");
  const [service, setService] = useState<string | null>(null);
  const [industry, setIndustry] = useState<string | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  const industries = useMemo(
    () => [...new Set(projects.map((p) => p.industry))].sort(),
    [projects],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter(
      (p) =>
        (!service || p.serviceSlug === service) &&
        (!industry || p.industry === industry) &&
        (!q ||
          p.title.toLowerCase().includes(q) ||
          p.client.toLowerCase().includes(q) ||
          p.summary.toLowerCase().includes(q) ||
          p.industry.toLowerCase().includes(q) ||
          p.tags.some((t) => t.toLowerCase().includes(q))),
    );
  }, [projects, query, service, industry]);

  const filterKey = `${query}|${service}|${industry}`;

  // Re-stagger the grid whenever the result set changes
  useLayoutEffect(() => {
    const el = gridRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        "[data-project-item]",
        { autoAlpha: 0, y: 24, scale: 0.97 },
        {
          autoAlpha: 1,
          y: 0,
          scale: 1,
          duration: 0.5,
          ease: "power3.out",
          stagger: 0.05,
          overwrite: true,
        },
      );
    }, el);
    return () => ctx.revert();
  }, [filterKey]);

  const hasFilters = query !== "" || service !== null || industry !== null;
  const reset = () => {
    setQuery("");
    setService(null);
    setIndustry(null);
  };

  // min-h-11 on small screens meets the 44px touch target; desktop keeps the
  // tighter pill height since pointer targets don't need the padding.
  const pill = (active: boolean) =>
    cn(
      "inline-flex items-center px-4 py-1.5 min-h-11 sm:min-h-9 border rounded-full font-medium text-sm transition-all duration-300",
      active
        ? "border-primary bg-primary text-white"
        : "hover:border-primary/50 hover:-translate-y-0.5",
    );

  return (
    <div>
      <div className="relative mb-6 max-w-md">
        <Search className="top-1/2 left-3 absolute size-4 text-muted-foreground -translate-y-1/2 pointer-events-none" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search work by client, industry, or tech…"
          className="pl-9"
          aria-label="Search portfolio"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setService(null)}
          className={pill(!service)}
        >
          All work ({projects.length})
        </button>
        {services.map((s) => {
          const count = projects.filter((p) => p.serviceSlug === s.slug).length;
          if (count === 0) return null;
          return (
            <button
              key={s.slug}
              type="button"
              onClick={() => setService((v) => (v === s.slug ? null : s.slug))}
              className={pill(service === s.slug)}
            >
              {s.name} ({count})
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-2 mt-3">
        {industries.map((ind) => (
          <button
            key={ind}
            type="button"
            onClick={() => setIndustry((v) => (v === ind ? null : ind))}
            className={cn(
              "inline-flex items-center px-3 py-1 min-h-11 sm:min-h-8 border rounded-full text-xs transition-all duration-300",
              industry === ind
                ? "border-primary/60 bg-primary/10 text-primary font-medium"
                : "text-muted-foreground hover:border-primary/40 hover:text-foreground",
            )}
          >
            {ind}
          </button>
        ))}
      </div>

      <p className="mt-6 text-muted-foreground text-sm" aria-live="polite">
        {filtered.length === projects.length
          ? `${projects.length} projects`
          : `${filtered.length} of ${projects.length} projects match`}
        {hasFilters && (
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1 ml-3 font-medium text-primary hover:underline"
          >
            <X className="size-3" /> Clear filters
          </button>
        )}
      </p>

      <div
        ref={gridRef}
        className="gap-6 grid md:grid-cols-2 lg:grid-cols-3 mt-8"
      >
        {filtered.map((project) => (
          <div key={project.slug} data-project-item className="h-full">
            <ProjectCard project={project} />
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="mt-8 p-10 border border-dashed rounded-xl text-center">
          <p className="font-display font-semibold text-lg">
            No projects match those filters
          </p>
          <p className="mx-auto mt-2 max-w-sm text-muted-foreground text-sm">
            Try a broader search we&apos;ve shipped in more industries than
            we&apos;ve written up here.
          </p>
          <Button variant="outline" className="mt-5" onClick={reset}>
            Clear all filters
          </Button>
        </div>
      )}
    </div>
  );
};
