"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";

import { EGG_EVENT, getFound, TOTAL } from "@/lib/eggs";

const COLORS = ["#3b82f6", "#8b5cf6", "#ffffff", "#60a5fa", "#fbbf24"];
const PARTICLES = 90;

/**
 * The completion moment, fired wherever the tenth egg happens to be found.
 *
 * This exists because the last find deserves more than the same small toast the
 * first nine got, and because the reward lives on `/hidden` — without a
 * takeover, someone could finish the hunt on the blog and never learn there was
 * anything to claim.
 *
 * Deliberately dismissible and non-blocking: it is a celebration, not a modal
 * the visitor has to defeat to keep reading. Escape or the backdrop closes it.
 */
export const SummitOverlay = () => {
  const [open, setOpen] = useState(false);
  const stage = useRef<HTMLDivElement>(null);

  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    const onFind = () => {
      // The store is written before the event dispatches, so this is the count
      // *including* the find that just happened.
      if (getFound().length === TOTAL) setOpen(true);
    };
    window.addEventListener(EGG_EVENT, onFind);
    return () => window.removeEventListener(EGG_EVENT, onFind);
  }, []);

  useEffect(() => {
    if (!open) return;

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);

    const host = stage.current;
    if (
      !host ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return () => document.removeEventListener("keydown", onKey);
    }

    const ctx = gsap.context(() => {
      for (let i = 0; i < PARTICLES; i += 1) {
        const bit = document.createElement("div");
        const size = gsap.utils.random(5, 12);
        bit.style.cssText = `position:absolute;top:-24px;width:${size}px;height:${size * gsap.utils.random(0.4, 1)}px;background:${COLORS[i % COLORS.length]};border-radius:${i % 3 === 0 ? "50%" : "2px"};will-change:transform,opacity`;
        bit.style.left = `${gsap.utils.random(0, 100)}%`;
        host.appendChild(bit);

        gsap
          .timeline({ onComplete: () => bit.remove() })
          .to(bit, {
            y: window.innerHeight + 60,
            x: gsap.utils.random(-120, 120),
            rotation: gsap.utils.random(-720, 720),
            duration: gsap.utils.random(2.2, 4),
            ease: "none",
            delay: gsap.utils.random(0, 1.4),
          })
          .to(bit, { opacity: 0, duration: 0.6 }, "-=0.6");
      }
    }, host);

    return () => {
      document.removeEventListener("keydown", onKey);
      ctx.revert();
    };
  }, [open, close]);

  if (!open) return null;

  return (
    <div
      className="z-[120] fixed inset-0 flex justify-center items-center bg-navy-950/85 backdrop-blur-sm p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close();
      }}
      data-lenis-prevent
    >
      <div
        ref={stage}
        aria-hidden="true"
        className="absolute inset-0 overflow-hidden pointer-events-none"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="All Easter eggs found"
        className="relative bg-navy-900/95 shadow-glow p-8 sm:p-12 border border-white/15 rounded-2xl w-full max-w-lg text-white text-center"
      >
        <p aria-hidden="true" className="text-5xl">
          🏔️
        </p>
        <p className="mt-5 font-mono text-white/45 text-xs uppercase tracking-[0.2em]">
          {TOTAL} of {TOTAL} found
        </p>
        <h2 className="mt-3 font-display font-bold text-gradient text-3xl sm:text-4xl">
          You reached the summit
        </h2>
        <p className="mx-auto mt-4 max-w-sm text-white/65 leading-7">
          That was not meant to be easy, and almost nobody gets here. There is
          something waiting for you.
        </p>

        <Link
          href="/hidden"
          onClick={close}
          className="inline-flex justify-center items-center bg-primary hover:bg-primary/90 shadow-glow mt-8 px-7 py-3 rounded-lg w-full sm:w-auto font-medium text-white text-sm transition-colors"
        >
          Claim your place →
        </Link>

        <button
          type="button"
          onClick={close}
          className="block mx-auto mt-4 text-white/40 hover:text-white/80 text-xs transition-colors"
        >
          later
        </button>
      </div>
    </div>
  );
};
