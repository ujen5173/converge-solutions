"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

import { EGG_EVENT, getEgg, getFound, TOTAL } from "@/lib/eggs";
import { useEggs } from "@/lib/use-eggs";

const DWELL_MS = 5000;

/**
 * The single "you found one" announcement, shared by every egg.
 *
 * Each egg used to own its own toast, which meant two firing at once stacked
 * and the running count lived nowhere. Centralising it means an egg's job is
 * just to call `findEgg` — the acknowledgement, the count, and the route into
 * the tracker are handled once, here.
 */
export const EggToast = () => {
  const found = useEggs();
  const [showing, setShowing] = useState<string | null>(null);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    const onFind = (event: Event) => {
      const id = (event as CustomEvent<string>).detail;
      // The tenth find belongs to SummitOverlay. Showing both would put a
      // small toast on top of the full-screen celebration of the same event.
      if (getFound().length === TOTAL) return;
      setShowing(id);
      if (timer.current) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setShowing(null), DWELL_MS);
    };

    window.addEventListener(EGG_EVENT, onFind);
    return () => {
      window.removeEventListener(EGG_EVENT, onFind);
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, []);

  const egg = showing ? getEgg(showing) : null;
  const complete = found.length === TOTAL;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed left-1/2 top-24 z-[96] w-[min(92vw,26rem)] -translate-x-1/2 rounded-xl border border-white/15 bg-navy-900/95 px-5 py-4 text-white shadow-glow backdrop-blur transition-all duration-500 ${
        egg
          ? "translate-y-0 opacity-100"
          : "pointer-events-none -translate-y-3 opacity-0"
      }`}
    >
      {egg && (
        <div className="flex items-start gap-3">
          <span aria-hidden="true" className="text-xl leading-none">
            {complete ? "🏔️" : "🥚"}
          </span>
          <div className="flex-1 min-w-0">
            <p className="font-mono text-[11px] text-white/45 uppercase tracking-[0.14em]">
              {complete ? "All found" : `Found ${found.length} of ${TOTAL}`}
            </p>
            <p className="mt-1 font-display font-semibold text-sm">
              {egg.name}
            </p>
            <Link
              href="/hidden"
              className="inline-block mt-2 text-[#60a5fa] hover:text-white text-xs underline underline-offset-4 transition-colors"
            >
              {complete ? "Claim your code →" : "See the full hunt →"}
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};
