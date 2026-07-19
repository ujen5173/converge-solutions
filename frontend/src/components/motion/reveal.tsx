"use client";

import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

type Variant = "up" | "left" | "right" | "scale" | "blur";

const FROM: Record<Variant, gsap.TweenVars> = {
  up: { autoAlpha: 0, y: 28 },
  left: { autoAlpha: 0, x: -44 },
  right: { autoAlpha: 0, x: 44 },
  scale: { autoAlpha: 0, y: 18, scale: 0.94 },
  blur: { autoAlpha: 0, y: 24, filter: "blur(10px)" },
};

const TO: Record<Variant, gsap.TweenVars> = {
  up: { autoAlpha: 1, y: 0 },
  left: { autoAlpha: 1, x: 0 },
  right: { autoAlpha: 1, x: 0 },
  scale: { autoAlpha: 1, y: 0, scale: 1 },
  blur: { autoAlpha: 1, y: 0, filter: "blur(0px)" },
};

/**
 * Scroll-into-view reveal with directional variants.
 * Respects prefers-reduced-motion (renders statically).
 */
export function Reveal({
  children,
  className,
  delay = 0,
  y = 28,
  variant = "up",
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  variant?: Variant;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const from = variant === "up" ? { autoAlpha: 0, y } : FROM[variant];
    const ctx = gsap.context(() => {
      gsap.fromTo(el, from, {
        ...TO[variant],
        duration: 0.9,
        delay,
        ease: "power3.out",
        scrollTrigger: { trigger: el, start: "top 88%", once: true },
      });
    });
    return () => ctx.revert();
  }, [delay, y, variant]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
