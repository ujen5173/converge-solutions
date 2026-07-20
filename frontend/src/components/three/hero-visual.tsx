"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef } from "react";

import { useInView } from "@/lib/use-in-view";

/** Lazy client-only mount for the Three.js hero; empty until loaded. */
const HeroCanvas = dynamic(() => import("./hero-canvas"), {
  ssr: false,
  loading: () => null,
});

export const HeroVisual = ({ className }: { className?: string }) => {
  // The hero simulation is the most expensive thing on the page, and it used to
  // keep stepping for the entire scroll of the home page — competing with Lenis
  // and every ScrollTrigger below the fold for the same 16ms budget.
  //
  // It is *paused* rather than unmounted: the scene opens with a 3.2s
  // convergence animation, so tearing it down and rebuilding it would replay
  // that whole entrance every time the visitor scrolled back to the top.
  // Freezing the frameloop keeps the scene exactly as it was and still hands
  // back every frame it would have spent off-screen.
  const { ref, inView } = useInView<HTMLDivElement>("200px");
  const everSeen = useRef(false);
  useEffect(() => {
    if (inView) everSeen.current = true;
  }, [inView]);

  return (
    <div ref={ref} className={className} aria-hidden="true">
      {(inView || everSeen.current) && <HeroCanvas paused={!inView} />}
    </div>
  );
};
