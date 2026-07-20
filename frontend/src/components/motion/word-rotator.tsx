"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";

import { cn } from "@/lib/utils";

/** Cycles through words with a masked roll-up animation. */
export const WordRotator = ({
  words,
  className,
  interval = 2600,
}: {
  words: string[];
  className?: string;
  interval?: number;
}) => {
  const [index, setIndex] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const reduced = useRef(false);

  useEffect(() => {
    reduced.current = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (reduced.current || words.length < 2) return;
    const id = setInterval(
      () => setIndex((i) => (i + 1) % words.length),
      interval
    );
    return () => clearInterval(id);
  }, [words.length, interval]);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || reduced.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { yPercent: 100, opacity: 0 },
        { yPercent: 0, opacity: 1, duration: 0.5, ease: "power3.out" }
      );
    });
    return () => ctx.revert();
  }, [index]);

  return (
    <span
      className={cn(
        "inline-block overflow-hidden align-bottom",
        className
      )}
    >
      <span ref={ref} className="inline-block will-change-transform">
        {words[index]}
      </span>
    </span>
  );
};
