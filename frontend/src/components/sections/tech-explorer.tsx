"use client";

import gsap from "gsap";
import { type KeyboardEvent, useLayoutEffect, useRef, useState } from "react";

import { Reveal } from "@/components/motion/reveal";
import { SectionHeading } from "@/components/sections/section-heading";
import { cn } from "@/lib/utils";

interface Tech {
  name: string;
  mark: string;
  color: string;
  blurb: string;
}

const CATEGORIES: { label: string; techs: Tech[] }[] = [
  {
    label: "Frontend",
    techs: [
      {
        name: "React",
        mark: "Re",
        color: "#61DAFB",
        blurb: "Our default for every web interface we ship.",
      },
      {
        name: "Next.js",
        mark: "N",
        color: "#0f172a",
        blurb: "SSR, SEO, and speed — the frame around our React work.",
      },
      {
        name: "TypeScript",
        mark: "TS",
        color: "#3178C6",
        blurb: "Types across the whole stack. Non-negotiable.",
      },
      {
        name: "Tailwind CSS",
        mark: "Tw",
        color: "#38BDF8",
        blurb: "Design systems that ship as fast as we think.",
      },
      {
        name: "Three.js",
        mark: "3D",
        color: "#a78bfa",
        blurb: "WebGL scenes like the ones on this site.",
      },
      {
        name: "GSAP",
        mark: "G",
        color: "#88CE02",
        blurb: "Scroll choreography and micro-interactions.",
      },
    ],
  },
  {
    label: "Backend & Data",
    techs: [
      {
        name: "Node.js",
        mark: "No",
        color: "#83CD29",
        blurb: "APIs and services in the same language as the front.",
      },
      {
        name: "PostgreSQL",
        mark: "Pg",
        color: "#5b9ad9",
        blurb: "The database we trust with banks' reconciliation.",
      },
      {
        name: "GraphQL",
        mark: "Ql",
        color: "#E10098",
        blurb: "Typed APIs for complex product surfaces.",
      },
      {
        name: "Redis",
        mark: "Rd",
        color: "#DC382D",
        blurb: "Queues, caches, and real-time state.",
      },
      {
        name: "Python",
        mark: "Py",
        color: "#f2c94c",
        blurb: "Data pipelines and the ML behind predictive maintenance.",
      },
      {
        name: "Strapi",
        mark: "St",
        color: "#7f74f8",
        blurb: "Headless CMS powering content-editable sites like this one.",
      },
    ],
  },
  {
    label: "Cloud & DevOps",
    techs: [
      {
        name: "AWS",
        mark: "AWS",
        color: "#FF9900",
        blurb: "Our most-used cloud — landing zones to FinOps.",
      },
      {
        name: "Azure",
        mark: "Az",
        color: "#4fa3e3",
        blurb: "First choice for Microsoft-centric enterprises.",
      },
      {
        name: "Google Cloud",
        mark: "GC",
        color: "#4285F4",
        blurb: "BigQuery-heavy data platforms live here.",
      },
      {
        name: "Kubernetes",
        mark: "K8s",
        color: "#7aa5f8",
        blurb: "Container orchestration for multi-tenant platforms.",
      },
      {
        name: "Docker",
        mark: "Dk",
        color: "#2496ED",
        blurb: "Every project ships in containers, dev to prod.",
      },
      {
        name: "Terraform",
        mark: "Tf",
        color: "#a98af5",
        blurb: "Infrastructure as reviewable, repeatable code.",
      },
    ],
  },
  {
    label: "Mobile & Integration",
    techs: [
      {
        name: "Flutter",
        mark: "Fl",
        color: "#54C5F8",
        blurb: "Member apps, driver apps, field tools — one codebase.",
      },
      {
        name: "React Native",
        mark: "RN",
        color: "#61DAFB",
        blurb: "When the web team should own mobile too.",
      },
      {
        name: "eSewa",
        mark: "eS",
        color: "#60BB46",
        blurb: "Nepal's wallet, wired into billing flows.",
      },
      {
        name: "Khalti",
        mark: "Kh",
        color: "#9d7bea",
        blurb: "Payments for subscriptions and storefronts.",
      },
      {
        name: "Firebase",
        mark: "Fb",
        color: "#FFCA28",
        blurb: "Push, auth, and analytics for mobile products.",
      },
      {
        name: "IoT & Devices",
        mark: "IoT",
        color: "#8B5CF6",
        blurb: "Cash recyclers, turnstiles, sensors — the physical edge.",
      },
    ],
  },
];

/**
 * Interactive toolbox: category tabs swap a grid of brand-colored tech tiles
 * with a staggered GSAP entrance; each tile explains how we actually use it.
 */
export const TechExplorer = () => {
  const [active, setActive] = useState(0);
  const grid = useRef<HTMLDivElement>(null);
  const tabs = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = grid.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        "[data-tech-tile]",
        { autoAlpha: 0, y: 22, scale: 0.95 },
        {
          autoAlpha: 1,
          y: 0,
          scale: 1,
          duration: 0.45,
          stagger: 0.05,
          ease: "power2.out",
          // Clear the inline transform/visibility GSAP leaves behind, so the
          // tiles' own hover transitions aren't overridden once settled.
          clearProps: "transform,visibility,opacity",
        },
      );
    }, el);
    return () => ctx.revert();
  }, [active]);

  /** Roving arrow-key navigation between category tabs. */
  const onTabKeyDown = (e: KeyboardEvent) => {
    const delta =
      e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!delta) return;
    e.preventDefault();
    const next = (active + delta + CATEGORIES.length) % CATEGORIES.length;
    setActive(next);
    tabs.current
      ?.querySelectorAll<HTMLButtonElement>("[role='tab']")
      [next]?.focus();
  };

  return (
    <section className="py-24 border-b">
      <div className="mx-auto px-4 sm:px-6 max-w-6xl">
        <SectionHeading
          eyebrow="Our Toolbox"
          title="Technologies we build with"
          intro="Boring where boring is right, cutting-edge where it pays. Every tool here has shipped to production for a real client — no résumé-driven development."
          align="center"
        />

        <Reveal className="mb-10">
          <div
            ref={tabs}
            role="tablist"
            aria-label="Technology categories"
            onKeyDown={onTabKeyDown}
            className="flex flex-wrap justify-center gap-2"
          >
            {CATEGORIES.map((cat, i) => (
              <button
                key={cat.label}
                type="button"
                role="tab"
                id={`tech-tab-${i}`}
                aria-selected={i === active}
                aria-controls="tech-panel"
                tabIndex={i === active ? 0 : -1}
                onClick={() => setActive(i)}
                className={cn(
                  "px-5 py-2 border rounded-full font-display font-medium text-sm transition-all",
                  i === active
                    ? "border-primary bg-primary text-white shadow-glow"
                    : "hover:border-primary/50 hover:text-primary",
                )}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </Reveal>

        <div
          ref={grid}
          id="tech-panel"
          role="tabpanel"
          aria-labelledby={`tech-tab-${active}`}
          className="gap-4 grid sm:grid-cols-2 lg:grid-cols-3"
        >
          {CATEGORIES[active].techs.map((tech) => (
            <div
              key={tech.name}
              data-tech-tile
              className="tech-tile group flex items-start gap-4 bg-card hover:shadow-lg p-5 border rounded-xl transition-all hover:-translate-y-0.5 duration-300"
              style={{ ["--tc" as string]: tech.color }}
            >
              <span className="tech-tile-mark flex justify-center items-center rounded-lg size-12 font-display font-bold text-sm shrink-0">
                {tech.mark}
              </span>
              <span>
                <span className="block font-display font-semibold">
                  {tech.name}
                </span>
                <span className="block mt-0.5 text-muted-foreground text-sm leading-6">
                  {tech.blurb}
                </span>
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
