"use client";

import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import { Card, CardContent } from "@/components/ui/card";
import type { ProcessStep } from "@/lib/types";

gsap.registerPlugin(ScrollTrigger);

/**
 * Numbered process cards over a gradient timeline that draws itself as the
 * section scrolls into view; cards pop in sequence along it.
 */
export const ProcessSteps = ({ steps }: { steps: ProcessStep[] }) => {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        "[data-process-line]",
        { scaleX: 0 },
        {
          scaleX: 1,
          ease: "none",
          scrollTrigger: {
            trigger: el,
            start: "top 78%",
            end: "bottom 65%",
            scrub: 0.5,
          },
        },
      );
      gsap.fromTo(
        "[data-process-card]",
        { autoAlpha: 0, y: 36, scale: 0.96 },
        {
          autoAlpha: 1,
          y: 0,
          scale: 1,
          duration: 0.7,
          stagger: 0.14,
          ease: "power3.out",
          scrollTrigger: { trigger: el, start: "top 80%", once: true },
        },
      );
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={ref} className="relative">
      <div
        data-process-line
        aria-hidden="true"
        className="absolute top-9 right-[12%] left-[12%] hidden h-px origin-left bg-linear-to-r from-electric via-violet-brand to-electric/30 lg:block"
      />
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((step, i) => (
          <div key={step.title} data-process-card className="h-full">
            <Card className="relative h-full bg-card">
              <CardContent className="p-6">
                <span className="relative inline-flex size-12 items-center justify-center rounded-full border border-primary/30 bg-background font-display text-sm font-bold text-primary">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-4 font-display text-lg font-semibold">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {step.description}
                </p>
              </CardContent>
            </Card>
          </div>
        ))}
      </div>
    </div>
  );
};
