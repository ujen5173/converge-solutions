"use client";

import dynamic from "next/dynamic";

import { useInView } from "@/lib/use-in-view";
import { cn } from "@/lib/utils";

const WaveCanvas = dynamic(() => import("./wave-canvas"), {
  ssr: false,
  loading: () => null,
});

/** Lazy, visibility-gated particle-wave backdrop for CTA bands. */
export const CtaWave = ({ className }: { className?: string }) => {
  const { ref, inView } = useInView<HTMLDivElement>();
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0", className)}
    >
      {inView && <WaveCanvas />}
    </div>
  );
};
