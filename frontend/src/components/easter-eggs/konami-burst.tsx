"use client";

import { useCallback, useRef } from "react";
import gsap from "gsap";

import { findEgg } from "@/lib/eggs";
import { useKeySequence } from "@/lib/use-key-sequence";

/** ↑ ↑ ↓ ↓ ← → ← → B A. `KeyboardEvent.key` values, lowercased. */
const KONAMI = [
  "arrowup",
  "arrowup",
  "arrowdown",
  "arrowdown",
  "arrowleft",
  "arrowright",
  "arrowleft",
  "arrowright",
  "b",
  "a",
] as const;

const COLORS = ["#3b82f6", "#8b5cf6", "#ffffff", "#60a5fa"];
const PARTICLES = 44;

/**
 * Konami code → a firework of brand confetti.
 *
 * Particles are created and destroyed per trigger rather than pooled: this
 * fires maybe once per visitor who finds it, so holding 44 nodes in the DOM for
 * a whole session to save an allocation nobody will notice is the wrong trade.
 *
 * The "you found one" toast is not here — `EggToast` owns that for every egg.
 * Under `prefers-reduced-motion` this contributes nothing and the toast alone
 * carries the reward, which is the right degradation: the acknowledgement
 * shouldn't be withheld over a system setting.
 */
export const KonamiBurst = () => {
  const stage = useRef<HTMLDivElement>(null);

  const fire = useCallback(() => {
    findEgg("konami");

    const host = stage.current;
    if (!host) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      for (let i = 0; i < PARTICLES; i += 1) {
        const bit = document.createElement("div");
        const size = gsap.utils.random(5, 11);
        bit.style.cssText = `position:absolute;bottom:-20px;width:${size}px;height:${size * gsap.utils.random(0.4, 1)}px;background:${COLORS[i % COLORS.length]};border-radius:${i % 3 === 0 ? "50%" : "2px"};will-change:transform,opacity`;
        bit.style.left = `${gsap.utils.random(5, 95)}%`;
        host.appendChild(bit);

        gsap
          .timeline({ onComplete: () => bit.remove() })
          .to(bit, {
            y: -gsap.utils.random(
              window.innerHeight * 0.45,
              window.innerHeight * 0.95,
            ),
            x: gsap.utils.random(-140, 140),
            rotation: gsap.utils.random(-540, 540),
            duration: gsap.utils.random(1.1, 1.9),
            ease: "power2.out",
          })
          .to(bit, { opacity: 0, duration: 0.5 }, "-=0.5");
      }
    }, host);

    // Reverting immediately would kill the tweens mid-flight, so the context is
    // torn down only once the longest possible flight has landed.
    window.setTimeout(() => ctx.revert(), 2600);
  }, []);

  useKeySequence(KONAMI, fire);

  return (
    <div
      ref={stage}
      aria-hidden="true"
      className="z-[95] fixed inset-0 overflow-hidden pointer-events-none"
    />
  );
};
