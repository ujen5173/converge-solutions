"use client";

import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";

import { cn } from "@/lib/utils";

/**
 * Masked word-by-word hero headline reveal. The final two words get the brand
 * gradient. Renders statically under prefers-reduced-motion.
 */
export const HeroTitle = ({
  title,
  className,
}: {
  title: string;
  className?: string;
}) => {
  const ref = useRef<HTMLHeadingElement>(null);
  const words = title.split(" ");
  const gradientFrom = Math.max(words.length - 2, 1);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        el.querySelectorAll("[data-word]"),
        { yPercent: 120, opacity: 0, rotate: 4 },
        {
          yPercent: 0,
          opacity: 1,
          rotate: 0,
          duration: 1.1,
          stagger: 0.07,
          delay: 0.15,
          ease: "power4.out",
        },
      );
    }, el);
    return () => ctx.revert();
  }, [title]);

  return (
    <h1 ref={ref} className={className}>
      {words.map((word, i) => (
        <span
          key={i}
          className="inline-block overflow-hidden pb-1 align-bottom"
        >
          <span
            data-word
            className={cn(
              "inline-block will-change-transform",
              i >= gradientFrom && "text-gradient",
            )}
          >
            {word}
            {i < words.length - 1 ? " " : ""}
          </span>
        </span>
      ))}
    </h1>
  );
};
