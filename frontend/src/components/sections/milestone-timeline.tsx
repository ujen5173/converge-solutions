"use client";

import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import { cn } from "@/lib/utils";
import type { Milestone } from "@/lib/types";

gsap.registerPlugin(ScrollTrigger);

/**
 * Company timeline: a gradient spine draws itself as you scroll while a glowing
 * dot travels down it; milestone cards alternate sides and slide in from
 * their own edge. Single-column with a left spine on mobile.
 */
export function MilestoneTimeline({ milestones }: { milestones: Milestone[] }) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      const trigger = {
        trigger: el,
        start: "top 75%",
        end: "bottom 70%",
        scrub: 0.6,
      };
      gsap.fromTo(
        "[data-timeline-line]",
        { scaleY: 0 },
        { scaleY: 1, ease: "none", scrollTrigger: trigger }
      );
      gsap.fromTo(
        "[data-timeline-dot]",
        { top: "0%" },
        { top: "100%", ease: "none", scrollTrigger: trigger }
      );
      gsap.utils
        .toArray<HTMLElement>("[data-timeline-item]", el)
        .forEach((item, i) => {
          const fromRight = i % 2 === 1;
          gsap.fromTo(
            item,
            { autoAlpha: 0, x: fromRight ? 48 : -48 },
            {
              autoAlpha: 1,
              x: 0,
              duration: 0.8,
              ease: "power3.out",
              scrollTrigger: { trigger: item, start: "top 85%", once: true },
            }
          );
        });
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={ref} className="relative">
      {/* Spine */}
      <div
        aria-hidden="true"
        className="absolute top-0 bottom-0 left-4 w-px bg-border md:left-1/2"
      >
        <div
          data-timeline-line
          className="h-full w-px origin-top bg-linear-to-b from-electric via-violet-brand to-electric/40"
        />
        <div
          data-timeline-dot
          className="absolute left-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-violet-brand shadow-glow"
        />
      </div>

      <ol className="space-y-10 md:space-y-14">
        {milestones.map((m, i) => {
          const right = i % 2 === 1;
          return (
            <li
              key={m.year + m.title}
              data-timeline-item
              className={cn(
                "relative pl-12 md:grid md:grid-cols-2 md:gap-16 md:pl-0",
                right ? "" : ""
              )}
            >
              {/* Year node on the spine */}
              <span
                aria-hidden="true"
                className="absolute top-1 left-4 flex size-3 -translate-x-1/2 items-center justify-center md:left-1/2"
              >
                <span className="absolute size-3 rounded-full border-2 border-primary bg-background" />
              </span>

              <div
                className={cn(
                  "md:col-start-1",
                  right && "md:col-start-2",
                  !right && "md:text-right"
                )}
              >
                <p className="font-display text-sm font-bold tracking-widest text-primary">
                  {m.year}
                </p>
                <h3 className="mt-1.5 font-display text-xl font-semibold tracking-tight">
                  {m.title}
                </h3>
                <p className="mt-2 leading-7 text-muted-foreground">
                  {m.description}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
