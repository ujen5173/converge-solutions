"use client";

import dynamic from "next/dynamic";

import { useInView } from "@/lib/use-in-view";
import { cn } from "@/lib/utils";

const StreamCanvas = dynamic(() => import("./stream-canvas"), {
  ssr: false,
  loading: () => null,
});

/** Lazy, visibility-gated data-stream backdrop for the stats band. */
export const StatsStream = ({ className }: { className?: string }) => {
  const { ref, inView } = useInView<HTMLDivElement>();
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0", className)}
    >
      {inView && <StreamCanvas />}
    </div>
  );
};
