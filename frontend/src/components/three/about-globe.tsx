"use client";

import dynamic from "next/dynamic";

import { useInView } from "@/lib/use-in-view";
import { cn } from "@/lib/utils";

const GlobeCanvas = dynamic(() => import("./globe-canvas"), {
  ssr: false,
  loading: () => null,
});

/** Lazy, visibility-gated globe for the About page's global-reach band. */
export function AboutGlobe({ className }: { className?: string }) {
  const { ref, inView } = useInView<HTMLDivElement>();
  return (
    <div ref={ref} aria-hidden="true" className={cn("relative", className)}>
      {inView && <GlobeCanvas />}
    </div>
  );
}
