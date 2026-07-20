"use client";

import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import { cn } from "@/lib/utils";

gsap.registerPlugin(ScrollTrigger);

/**
 * Animates the numeric part of a stat value ("150+", "$1.2M", "98%") counting
 * up when scrolled into view. Non-numeric values render statically.
 */
export const CountUp = ({
  value,
  className,
}: {
  value: string;
  className?: string;
}) => {
  const ref = useRef<HTMLSpanElement>(null);
  const match = /^([^0-9]*)([0-9]+(?:\.[0-9]+)?)(.*)$/.exec(value);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !match) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const [, prefix, num, suffix] = match;
    const target = parseFloat(num);
    const decimals = num.includes(".") ? num.split(".")[1].length : 0;
    const state = { n: 0 };

    const ctx = gsap.context(() => {
      gsap.to(state, {
        n: target,
        duration: 1.6,
        ease: "power2.out",
        scrollTrigger: { trigger: el, start: "top 90%", once: true },
        onUpdate: () => {
          el.textContent = `${prefix}${state.n.toFixed(decimals)}${suffix}`;
        },
      });
    });
    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  // tabular-nums keeps the digits a fixed width: the value is rewritten every
  // frame while counting, and proportional numerals make the layout jitter.
  return (
    <span ref={ref} className={cn("tabular-nums", className)}>
      {value}
    </span>
  );
};
