"use client";

import Logo from "@/components/logo";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useLayoutEffect, useRef } from "react";

gsap.registerPlugin(ScrollTrigger);

/**
 * Module-level, so it survives the remount this template gets on every route
 * change but resets on a hard load — which is exactly the distinction we want.
 * The first mount of a session is the landing page, and `IntroLoader` (root
 * layout) already owns that entrance; running the page turn on top of it would
 * play two transitions at once.
 */
let hasEntered = false;

/**
 * Book page-turn transition between routes: a full-screen leaf hinged on the
 * left edge — branded cover on the front, paper on the back — rotates open in
 * 3D to reveal the incoming page, its shadow sliding off the content beneath.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;

    const book = el.querySelector<HTMLElement>("[data-book]");
    const content = el.querySelector<HTMLElement>("[data-page-content]");
    const hide = () => book?.style.setProperty("display", "none");

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // First paint of the session, or reduced motion: no page turn. The content
    // is left visible as authored — the intro loader fades it in on a cold
    // load, and reduced-motion users get it immediately.
    if (!hasEntered || reduced) {
      hasEntered = true;
      hide();
      return;
    }

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: { ease: "power2.inOut" },
        onComplete: () => {
          hide();
          // A transform left on the wrapper breaks position:fixed and
          // ScrollTrigger pinning (the horizontal services showcase needs it).
          if (content) gsap.set(content, { clearProps: "all" });
          ScrollTrigger.refresh();
        },
      });

      tl.to("[data-book-logo]", {
        opacity: 0,
        y: -10,
        duration: 0.32,
        delay: 0.08,
        ease: "power2.in",
      })
        .to(
          "[data-book-leaf]",
          { rotateY: -180, duration: 1.05 },
          0.12,
        )
        .to(
          "[data-book-shadow]",
          { opacity: 0, duration: 0.85, ease: "power2.out" },
          0.3,
        )
        .fromTo(
          content,
          { x: 44, opacity: 0 },
          { x: 0, opacity: 1, duration: 0.7, ease: "power2.out" },
          0.5,
        );
    }, el);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={root}>
      <div
        data-book
        aria-hidden="true"
        className="z-90 fixed inset-0 pointer-events-none"
        style={{ perspective: "2600px" }}
      >
        {/* Shadow the lifting page casts on the content beneath */}
        <div
          data-book-shadow
          className="absolute inset-0 bg-linear-to-r from-black/70 via-black/40 to-black/20"
        />
        {/* The turning leaf, hinged at the left edge like a book spine */}
        <div
          data-book-leaf
          className="absolute inset-0 will-change-transform [transform-style:preserve-3d]"
          style={{ transformOrigin: "left center" }}
        >
          {/* Front branded cover */}
          <div className="absolute inset-0 flex justify-center items-center band-dark [backface-visibility:hidden]">
            <div className="absolute inset-0 grid-overlay" />
            {/* Page-curl sheen along the turning edge */}
            <div className="right-0 absolute inset-y-0 bg-linear-to-l from-black/50 to-transparent w-40" />
            <div className="left-0 absolute inset-y-0 bg-linear-to-r from-black/40 to-transparent w-10" />
            <span data-book-logo className="inline-block relative">
              <Logo className="h-20" />
            </span>
          </div>
          {/* Back — the reverse of the paper, seen mid-turn */}
          <div className="absolute inset-0 bg-navy-900 [backface-visibility:hidden] [transform:rotateY(180deg)]">
            <div className="absolute inset-0 grid-overlay opacity-60" />
            <div className="left-0 absolute inset-y-0 bg-linear-to-r from-black/50 to-transparent w-40" />
          </div>
        </div>
      </div>
      <div data-page-content>{children}</div>
    </div>
  );
}
