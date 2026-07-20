"use client";

import { X } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";

import { GLOBE_ALL } from "@/lib/globe-locations";
import { useInView } from "@/lib/use-in-view";
import { cn } from "@/lib/utils";

const GlobeCanvas = dynamic(() => import("./globe-canvas"), {
  ssr: false,
  loading: () => null,
});

/**
 * Lazy, visibility-gated globe for the About page's global-reach band.
 *
 * Selection lives here rather than inside the canvas so the detail card can be
 * real DOM: readable at any viewport, styled with the same tokens as the rest
 * of the page, and reachable without a pointing device. The city chips below
 * the globe are the keyboard path to every pin — WebGL has no accessibility
 * tree, so the interaction has to exist twice or it doesn't exist at all.
 */
export const AboutGlobe = ({ className }: { className?: string }) => {
  const { ref, inView } = useInView<HTMLDivElement>();
  const [selected, setSelected] = useState<number | null>(null);
  const active = selected === null ? null : GLOBE_ALL[selected];

  return (
    <div className={cn("flex flex-col", className)}>
      {/* The canvas is a direct child of the sized container: r3f measures its
          own wrapper, so keep the box that carries the dimensions right above
          it. */}
      <div
        ref={ref}
        className="relative w-full aspect-square cursor-grab active:cursor-grabbing"
      >
        {inView && <GlobeCanvas selected={selected} onSelect={setSelected} />}

        {/* Detail card. Anchored to the bottom of the globe box so it never
            pushes the section's layout around as selections change. */}
        {active ? (
          <div
            key={active.name}
            className="right-0 bottom-0 left-0 absolute bg-navy-950/85 backdrop-blur-md p-4 border border-white/12 rounded-xl animate-in duration-300 fade-in slide-in-from-bottom-2"
          >
            <div className="flex justify-between items-start gap-3">
              <div>
                <p className="font-display font-semibold text-white text-sm">
                  {active.name}
                </p>
                <p className="mt-0.5 font-mono text-[10px] text-electric uppercase tracking-[0.16em]">
                  {active.country} · {active.note}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close location details"
                className="hover:bg-white/10 p-1 rounded-md text-white/50 hover:text-white transition-colors shrink-0"
              >
                <X className="size-3.5" />
              </button>
            </div>
            <p className="mt-2.5 text-white/70 text-xs leading-5">
              {active.blurb}
            </p>
            <dl className="flex gap-6 mt-3 pt-3 border-white/10 border-t">
              {active.facts.map((f) => (
                <div key={f.label}>
                  <dt className="text-[10px] text-white/45 uppercase tracking-wider">
                    {f.label}
                  </dt>
                  <dd className="mt-0.5 font-display font-semibold text-[13px] text-white">
                    {f.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        ) : (
          <p
            aria-hidden="true"
            className="bottom-1 left-1/2 absolute text-white/40 text-[11px] text-center -translate-x-1/2 pointer-events-none"
          >
            Drag to spin · click a pin for details
          </p>
        )}
      </div>

      <ul className="flex flex-wrap justify-center gap-2 mt-6">
        {GLOBE_ALL.map((loc, i) => (
          <li key={loc.name}>
            <button
              type="button"
              aria-pressed={selected === i}
              onClick={() => setSelected(selected === i ? null : i)}
              className={cn(
                "px-3 py-1.5 border rounded-full text-xs transition-colors duration-300",
                selected === i
                  ? "bg-white/15 border-white/30 text-white"
                  : "bg-white/5 border-white/10 text-white/60 hover:text-white hover:border-white/25",
              )}
            >
              {loc.name}
              <span className="sr-only">
                {" "}
                — {loc.country}, {loc.note}. {loc.blurb}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
};
