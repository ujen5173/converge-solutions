"use client";

import gsap from "gsap";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

/**
 * Cycles through words with a masked roll-up animation: the outgoing word
 * rolls out through the top while the incoming one rolls up from below, the
 * mask morphs to the new word's width so surrounding copy never snaps, and an
 * electric rule wipes across to punctuate the swap.
 *
 * `className` is applied to the word layers, not just the wrapper, on purpose.
 * `.text-gradient` uses `background-clip: text`, which cannot mask text living
 * inside a transformed (composited) descendant — putting the gradient on the
 * wrapper while animating a child renders the word invisible.
 */

const prefersReduced = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** `from` is the word rolling out; `null` on first paint (nothing to roll). */
type Phase = { from: number | null; to: number };

export const WordRotator = ({
  words,
  className,
  interval = 2600,
}: {
  words: string[];
  className?: string;
  interval?: number;
}) => {
  const list = words.length > 0 ? words : [""];
  const [phase, setPhase] = useState<Phase>({ from: null, to: 0 });

  // Clamp: the CMS can hand us a shorter list than the one we started cycling.
  const to = phase.to % list.length;
  const from = phase.from === null ? null : phase.from % list.length;

  const wrapRef = useRef<HTMLSpanElement>(null);
  const sizerRef = useRef<HTMLSpanElement>(null);
  const inRef = useRef<HTMLSpanElement>(null);
  const outRef = useRef<HTMLSpanElement>(null);
  const ruleRef = useRef<HTMLSpanElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);

  useEffect(() => {
    if (list.length < 2 || prefersReduced()) return;
    const id = setInterval(
      () => setPhase((p) => ({ from: p.to, to: (p.to + 1) % list.length })),
      interval,
    );
    return () => clearInterval(id);
  }, [list.length, interval]);

  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    const sizer = sizerRef.current;
    const incoming = inRef.current;
    if (!wrap || !sizer || !incoming) return;

    // The sizer is `whitespace-nowrap`, so it reports the word's intrinsic
    // width even while the wrapper is pinned narrower mid-morph.
    const width = sizer.getBoundingClientRect().width;

    // First paint and reduced motion both land the word statically.
    if (from === null || prefersReduced()) {
      gsap.set(wrap, { width });
      gsap.set(incoming, { yPercent: 0, opacity: 1, filter: "blur(0px)" });
      return;
    }

    tlRef.current?.kill();
    const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
    tlRef.current = tl;

    tl.to(wrap, { width, duration: 0.55, ease: "power3.inOut" }, 0)
      .fromTo(
        outRef.current,
        { yPercent: 0, opacity: 1, filter: "blur(0px)" },
        {
          yPercent: -110,
          opacity: 0,
          filter: "blur(5px)",
          duration: 0.4,
          ease: "power2.in",
        },
        0,
      )
      .fromTo(
        incoming,
        { yPercent: 110, opacity: 0, filter: "blur(5px)" },
        { yPercent: 0, opacity: 1, filter: "blur(0px)", duration: 0.55 },
        0.14,
      )
      .fromTo(
        ruleRef.current,
        { scaleX: 0, transformOrigin: "left center" },
        { scaleX: 1, duration: 0.32, ease: "power2.out" },
        0,
      )
      .to(
        ruleRef.current,
        {
          scaleX: 0,
          transformOrigin: "right center",
          duration: 0.32,
          ease: "power2.in",
        },
        0.42,
      );

    // Killed rather than `ctx.revert()`-ed: reverting would strip the tweened
    // inline width off the wrapper, so the next swap would have no width to
    // morph from. No ScrollTriggers here, so nothing outlives the kill.
    return () => {
      tl.kill();
    };
  }, [to, from]);

  return (
    <span
      ref={wrapRef}
      className={cn(
        // Bottom padding gives descenders room inside the mask; the matching
        // negative margin keeps the baseline where the surrounding copy is.
        "relative inline-block align-bottom overflow-hidden pb-[0.18em] mb-[-0.18em]",
        className,
      )}
    >
      {/* Holds the line box open and measures the target width. */}
      <span
        ref={sizerRef}
        aria-hidden="true"
        className="invisible inline-block whitespace-nowrap"
      >
        {list[to]}
      </span>

      {from !== null && (
        <span
          ref={outRef}
          aria-hidden="true"
          className={cn(
            "absolute left-0 top-0 whitespace-nowrap will-change-transform",
            className,
          )}
        >
          {list[from]}
        </span>
      )}

      <span
        ref={inRef}
        className={cn(
          "absolute left-0 top-0 whitespace-nowrap will-change-transform",
          className,
        )}
      >
        {list[to]}
      </span>

      <span
        ref={ruleRef}
        aria-hidden="true"
        className="bottom-[0.18em] left-0 absolute bg-electric w-full h-px scale-x-0"
      />
    </span>
  );
};
