"use client";

import dynamic from "next/dynamic";

import { useInView } from "@/lib/use-in-view";
import { cn } from "@/lib/utils";

const ShapesCanvas = dynamic(() => import("./shapes-canvas"), {
  ssr: false,
  loading: () => null,
});

/** Lazy, visibility-gated floating-shapes backdrop for interior page heroes. */
export const HeroShapes = ({ className }: { className?: string }) => {
  const { ref, inView } = useInView<HTMLDivElement>();
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0", className)}
    >
      {inView && <ShapesCanvas />}
    </div>
  );
};
