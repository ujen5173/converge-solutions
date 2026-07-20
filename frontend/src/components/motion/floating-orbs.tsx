"use client";

import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";

/** Softly drifting gradient orbs for dark hero bands. */
export const FloatingOrbs = () => {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      gsap.to("[data-orb='1']", {
        y: 40,
        x: -30,
        duration: 7,
        yoyo: true,
        repeat: -1,
        ease: "sine.inOut",
      });
      gsap.to("[data-orb='2']", {
        y: -35,
        x: 25,
        duration: 9,
        yoyo: true,
        repeat: -1,
        ease: "sine.inOut",
      });
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <div
        data-orb="1"
        className="absolute -top-24 right-[-8%] h-96 w-96 rounded-full bg-electric/15 blur-3xl"
      />
      <div
        data-orb="2"
        className="absolute bottom-[-25%] left-[-6%] h-80 w-80 rounded-full bg-violet-brand/10 blur-3xl"
      />
    </div>
  );
};
