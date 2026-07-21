"use client";

import { useCallback, useRef } from "react";
import gsap from "gsap";

import { findEgg } from "@/lib/eggs";
import { useKeySequence } from "@/lib/use-key-sequence";

const WORD = ["n", "a", "m", "a", "s", "t", "e"] as const;

/** Marigold and rhododendron — the flowers you'd actually be garlanded with. */
const PETALS = ["#f59e0b", "#fb7185", "#f43f5e", "#fbbf24"];
const COUNT = 26;

/**
 * Type `namaste` → 🙏 and a drift of petals.
 *
 * The one egg that is about where we are rather than what we build, and the
 * easiest to guess for anyone who read "Kathmandu" on the contact page — which
 * is the point. A hunt needs a rung near the bottom of the ladder.
 */
export const Namaste = () => {
  const stage = useRef<HTMLDivElement>(null);

  const fire = useCallback(() => {
    findEgg("namaste");

    const host = stage.current;
    if (!host) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      const hands = document.createElement("div");
      hands.textContent = "🙏";
      hands.style.cssText =
        "position:absolute;left:50%;top:38%;font-size:64px;transform:translate(-50%,-50%)";
      host.appendChild(hands);
      gsap
        .timeline({ onComplete: () => hands.remove() })
        .fromTo(
          hands,
          { scale: 0.3, opacity: 0 },
          { scale: 1, opacity: 1, duration: 0.5, ease: "back.out(2)" },
        )
        .to(hands, { opacity: 0, y: -30, duration: 0.8, delay: 0.9 });

      for (let i = 0; i < COUNT; i += 1) {
        const petal = document.createElement("div");
        const size = gsap.utils.random(7, 14);
        petal.style.cssText = `position:absolute;top:-24px;width:${size}px;height:${size * 0.6}px;background:${PETALS[i % PETALS.length]};border-radius:50% 0 50% 0;will-change:transform,opacity`;
        petal.style.left = `${gsap.utils.random(0, 100)}%`;
        host.appendChild(petal);

        // Petals fall and sway rather than launch — this is a greeting, not a
        // celebration, so it should read as gentle next to the Konami burst.
        gsap
          .timeline({ onComplete: () => petal.remove() })
          .to(petal, {
            y: window.innerHeight + 40,
            rotation: gsap.utils.random(-220, 220),
            duration: gsap.utils.random(2.4, 4),
            ease: "none",
            delay: gsap.utils.random(0, 1.1),
          })
          .to(
            petal,
            {
              x: gsap.utils.random(-70, 70),
              duration: gsap.utils.random(1.2, 2),
              repeat: 1,
              yoyo: true,
              ease: "sine.inOut",
            },
            0,
          );
      }
    }, host);

    // Longest possible petal life: 1.1s delay + 4s fall, with margin.
    window.setTimeout(() => ctx.revert(), 5600);
  }, []);

  useKeySequence(WORD, fire);

  return (
    <div
      ref={stage}
      aria-hidden="true"
      className="z-[94] fixed inset-0 overflow-hidden pointer-events-none"
    />
  );
};
