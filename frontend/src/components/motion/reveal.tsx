"use client";

import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

type Variant = "up" | "left" | "right" | "scale" | "blur";

// `blur` animates a real CSS filter, which is composited per frame at the
// element's full size — cheap on a headline, expensive on a card grid. 6px
// still reads as a focus-in and costs noticeably less fill rate than 10px.
const FROM: Record<Variant, gsap.TweenVars> = {
  up: { autoAlpha: 0, y: 28 },
  left: { autoAlpha: 0, x: -44 },
  right: { autoAlpha: 0, x: 44 },
  scale: { autoAlpha: 0, y: 18, scale: 0.94 },
  blur: { autoAlpha: 0, y: 24, filter: "blur(6px)" },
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
export const Reveal = ({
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
}) => {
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
        // Keep the transform on the compositor for the life of the tween and
        // hand the layer back afterwards — a permanent will-change on every
        // Reveal on the page would pin dozens of layers in GPU memory.
        force3D: true,
        onComplete: () => {
          el.style.willChange = "";
        },
        scrollTrigger: { trigger: el, start: "top 88%", once: true },
      });
      el.style.willChange = "transform, opacity";
    });
    return () => ctx.revert();
  }, [delay, y, variant]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
};
