"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Quote } from "lucide-react";
import { useLayoutEffect, useRef } from "react";

import type { Testimonial } from "@/lib/types";
import { cn } from "@/lib/utils";

gsap.registerPlugin(ScrollTrigger);

function initials(name: string) {
  return name
    .replace(/^Dr\.\s+/, "")
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("");
}

const QuoteCard = ({
  testimonial,
  dark,
}: {
  testimonial: Testimonial;
  dark?: boolean;
}) => {
  return (
    <figure
      className={cn(
        "hover:shadow-lg p-6 border rounded-xl transition-shadow duration-300",
        dark
          ? "dark band-dark border-white/10 text-white"
          : "bg-card hover:border-primary/40",
      )}
    >
      <Quote
        className={cn("size-6", dark ? "text-electric/70" : "text-primary/40")}
        aria-hidden="true"
      />
      <blockquote
        className={cn(
          "mt-4 leading-7",
          dark ? "text-white/85" : "text-foreground/90",
        )}
      >
        “{testimonial.quote}”
      </blockquote>
      <figcaption className="flex items-center gap-3 mt-5 pt-4 border-current/10 border-t">
        <span
          className={cn(
            "flex justify-center items-center rounded-full size-10 font-display font-bold text-sm shrink-0",
            dark ? "bg-white/10 text-white" : "dark band-dark text-white",
          )}
        >
          {initials(testimonial.authorName)}
        </span>
        <span>
          <span className="block font-display font-semibold text-sm">
            {testimonial.authorName}
          </span>
          <span
            className={cn(
              "block text-xs",
              dark ? "text-white/60" : "text-muted-foreground",
            )}
          >
            {testimonial.authorRole}, {testimonial.company}
          </span>
        </span>
      </figcaption>
    </figure>
  );
};

/**
 * Three-column quote wall whose columns drift at different speeds as you
 * scroll the columns breathe instead of sitting in a static grid.
 */
export const TestimonialWall = ({
  testimonials,
}: {
  testimonials: Testimonial[];
}) => {
  const ref = useRef<HTMLDivElement>(null);

  const columns: Testimonial[][] = [[], [], []];
  testimonials.forEach((t, i) => columns[i % 3].push(t));

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const mm = gsap.matchMedia();
    mm.add("(min-width: 768px)", () => {
      const drifts = [50, -60, 30];
      const tweens = drifts.map((amount, i) =>
        gsap.fromTo(
          `[data-wall-col='${i}']`,
          { y: amount },
          {
            y: -amount,
            ease: "none",
            scrollTrigger: {
              trigger: el,
              start: "top bottom",
              end: "bottom top",
              scrub: 0.8,
            },
          },
        ),
      );
      return () =>
        tweens.forEach((tw) => {
          tw.scrollTrigger?.kill();
          tw.kill();
        });
    });
    return () => mm.revert();
  }, []);

  return (
    <div ref={ref} className="gap-6 grid md:grid-cols-3">
      {columns.map((column, colIdx) => (
        <div key={colIdx} data-wall-col={colIdx} className="space-y-6">
          {column.map((t, i) => (
            <QuoteCard
              key={t.authorName}
              testimonial={t}
              dark={(colIdx + i) % 4 === 1}
            />
          ))}
        </div>
      ))}
    </div>
  );
};
