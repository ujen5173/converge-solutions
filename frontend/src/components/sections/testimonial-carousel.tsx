"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Quote } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { Testimonial } from "@/lib/types";

export const TestimonialCarousel = ({
  testimonials,
}: {
  testimonials: Testimonial[];
}) => {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = testimonials.length;

  const next = useCallback(() => setIndex((i) => (i + 1) % count), [count]);
  const prev = useCallback(
    () => setIndex((i) => (i - 1 + count) % count),
    [count],
  );

  useEffect(() => {
    if (paused || count < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(next, 7000);
    return () => clearInterval(id);
  }, [paused, next, count]);

  if (count === 0) return null;
  const t = testimonials[index];

  return (
    <div
      className="relative mx-auto max-w-3xl"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <Quote className="mx-auto size-8 text-primary/40" aria-hidden="true" />
      <figure
        key={index}
        className="animate-in fade-in slide-in-from-bottom-2 duration-500 text-center"
      >
        <blockquote className="mt-6 text-xl leading-9 font-medium text-balance sm:text-2xl sm:leading-10">
          “{t.quote}”
        </blockquote>
        <figcaption className="mt-6">
          <p className="font-display font-semibold">{t.authorName}</p>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {t.authorRole}, {t.company}
          </p>
        </figcaption>
      </figure>

      {count > 1 && (
        <div className="mt-8 flex items-center justify-center gap-4">
          <Button
            variant="outline"
            size="icon-sm"
            onClick={prev}
            aria-label="Previous testimonial"
          >
            <ChevronLeft className="size-4" />
          </Button>
          <div className="flex items-center gap-2">
            {testimonials.map((item, i) => (
              <button
                key={item.authorName}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Go to testimonial ${i + 1}`}
                className={
                  i === index
                    ? "h-1.5 w-6 rounded-full bg-primary transition-all"
                    : "h-1.5 w-1.5 rounded-full bg-muted-foreground/30 transition-all hover:bg-muted-foreground/60"
                }
              />
            ))}
          </div>
          <Button
            variant="outline"
            size="icon-sm"
            onClick={next}
            aria-label="Next testimonial"
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
      )}
    </div>
  );
};
