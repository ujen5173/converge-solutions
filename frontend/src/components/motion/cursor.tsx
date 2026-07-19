"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";

/**
 * Custom cursor accent: a crisp dot plus a lagging ring that grows over
 * interactive elements. Renders alongside the native cursor (never replaces
 * it), desktop-pointer only, disabled under prefers-reduced-motion.
 */
export function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const dotEl = dot.current;
    const ringEl = ring.current;
    if (!dotEl || !ringEl) return;

    dotEl.style.opacity = "1";
    ringEl.style.opacity = "1";

    const dotX = gsap.quickTo(dotEl, "x", { duration: 0.12, ease: "power3.out" });
    const dotY = gsap.quickTo(dotEl, "y", { duration: 0.12, ease: "power3.out" });
    const ringX = gsap.quickTo(ringEl, "x", { duration: 0.4, ease: "power3.out" });
    const ringY = gsap.quickTo(ringEl, "y", { duration: 0.4, ease: "power3.out" });

    const onMove = (e: MouseEvent) => {
      dotX(e.clientX);
      dotY(e.clientY);
      ringX(e.clientX);
      ringY(e.clientY);
      const interactive = (e.target as Element | null)?.closest?.(
        "a, button, [role='button'], input, textarea, select, summary"
      );
      gsap.to(ringEl, {
        scale: interactive ? 2 : 1,
        opacity: interactive ? 0.9 : 0.55,
        duration: 0.3,
        ease: "power2.out",
      });
    };
    const onLeave = () => {
      gsap.to([dotEl, ringEl], { opacity: 0, duration: 0.2 });
    };
    const onEnter = () => {
      gsap.to(dotEl, { opacity: 1, duration: 0.2 });
      gsap.to(ringEl, { opacity: 0.55, duration: 0.2 });
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    document.documentElement.addEventListener("mouseleave", onLeave);
    document.documentElement.addEventListener("mouseenter", onEnter);
    return () => {
      window.removeEventListener("mousemove", onMove);
      document.documentElement.removeEventListener("mouseleave", onLeave);
      document.documentElement.removeEventListener("mouseenter", onEnter);
    };
  }, []);

  return (
    <>
      <div
        ref={dot}
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-[100] size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white opacity-0 mix-blend-difference"
      />
      <div
        ref={ring}
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-[100] size-8 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white opacity-0 mix-blend-difference"
      />
    </>
  );
}
