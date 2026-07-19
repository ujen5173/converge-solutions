"use client";

import dynamic from "next/dynamic";

/** Lazy client-only mount for the Three.js hero; empty until loaded. */
const HeroCanvas = dynamic(() => import("./hero-canvas"), {
  ssr: false,
  loading: () => null,
});

export function HeroVisual({ className }: { className?: string }) {
  return (
    <div className={className} aria-hidden="true">
      <HeroCanvas />
    </div>
  );
}
