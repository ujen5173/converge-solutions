"use client";

import Logo from "@/components/logo";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useLayoutEffect, useRef } from "react";

gsap.registerPlugin(ScrollTrigger);

/** Fired on `window` once the intro has fully cleared the viewport. */
export const INTRO_DONE_EVENT = "converge:intro-done";

/**
 * First-paint preloader: a 000 → 100 counter with a progress rule, then a
 * curtain wipe that hands the page over.
 *
 * Lives in the root layout, so it mounts once per hard load and never again on
 * client-side navigation — `template.tsx` owns those transitions and stands
 * down for the first route it sees.
 *
 * The count is gated on the real `load` event rather than being pure theatre:
 * it eases to 90 on its own and only completes once the browser says the page
 * is ready (with a ceiling so a slow third-party asset can't strand it).
 */
export const IntroLoader = () => {
  const root = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;

    const finish = () => {
      el.style.display = "none";
      document.documentElement.classList.remove("intro-locked");
      ScrollTrigger.refresh();
      window.dispatchEvent(new Event(INTRO_DONE_EVENT));
    };

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finish();
      return;
    }

    // Lenis is created in an effect that may not have run yet, so re-read it
    // at each call site rather than capturing it once.
    const lenis = () =>
      (window as unknown as { lenis?: { stop(): void; start(): void } }).lenis;

    document.documentElement.classList.add("intro-locked");
    lenis()?.stop();

    const counter = el.querySelector<HTMLElement>("[data-intro-count]");
    // Queried off the document: it lives in `template.tsx`, outside this
    // context's selector scope.
    const content = document.querySelector<HTMLElement>("[data-page-content]");
    const progress = { value: 0 };
    const render = () => {
      if (counter) {
        counter.textContent = Math.round(progress.value)
          .toString()
          .padStart(3, "0");
      }
    };

    const ctx = gsap.context(() => {
      gsap.set("[data-intro-bar]", {
        scaleX: 0,
        transformOrigin: "left center",
      });

      const tl = gsap.timeline({
        onComplete: () => {
          finish();
          lenis()?.start();
        },
      });

      tl.from("[data-intro-logo]", {
        opacity: 0,
        y: 18,
        filter: "blur(10px)",
        duration: 0.7,
        ease: "power2.out",
      })
        .from(
          "[data-intro-meta]",
          {
            opacity: 0,
            y: 12,
            duration: 0.5,
            stagger: 0.08,
            ease: "power2.out",
          },
          0.15,
        )
        // Climb to 90 on a curve that decelerates, so the wait never feels linear.
        .to(
          progress,
          { value: 90, duration: 1.5, ease: "power2.out", onUpdate: render },
          0.1,
        )
        .to(
          "[data-intro-bar]",
          { scaleX: 0.9, duration: 1.5, ease: "power2.out" },
          0.1,
        )
        // Hold until the document is actually loaded (capped at 2.5s).
        .add(() => {
          if (document.readyState === "complete") return;
          tl.pause();
          const release = () => {
            clearTimeout(timer);
            window.removeEventListener("load", release);
            tl.resume();
          };
          const timer = setTimeout(release, 2500);
          window.addEventListener("load", release, { once: true });
        })
        .to(progress, {
          value: 100,
          duration: 0.45,
          ease: "power1.inOut",
          onUpdate: render,
        })
        .to(
          "[data-intro-bar]",
          { scaleX: 1, duration: 0.45, ease: "power1.inOut" },
          "<",
        )
        .to(
          "[data-intro-fade]",
          {
            opacity: 0,
            y: -14,
            duration: 0.4,
            stagger: 0.05,
            ease: "power2.in",
          },
          "+=0.15",
        )
        // Curtain wipe: the panel clips away upward off its own bottom edge.
        .to(
          el,
          {
            clipPath: "inset(0% 0% 100% 0%)",
            duration: 0.9,
            ease: "power4.inOut",
          },
          "-=0.15",
        )
        .fromTo(
          content,
          { opacity: 0, y: 28 },
          {
            opacity: 1,
            y: 0,
            duration: 0.8,
            ease: "power3.out",
            // A lingering transform on the wrapper would break position:fixed
            // and ScrollTrigger pinning further down the page.
            clearProps: "all",
          },
          "-=0.55",
        );
    }, el);

    return () => {
      ctx.revert();
      document.documentElement.classList.remove("intro-locked");
      lenis()?.start();
    };
  }, []);

  return (
    <div
      ref={root}
      role="status"
      aria-label="Loading"
      className="z-100 fixed inset-0 flex flex-col justify-between band-dark p-6 sm:p-10 overflow-hidden text-white"
      style={{ clipPath: "inset(0% 0% 0% 0%)" }}
    >
      <div className="absolute inset-0 grid-overlay" />

      <div
        data-intro-fade
        className="relative flex justify-between items-start"
      >
        <span
          data-intro-meta
          className="text-white/45 text-xs uppercase tracking-[0.24em]"
        >
          Converge Solutions
        </span>
        <span
          data-intro-meta
          className="text-white/45 text-xs uppercase tracking-[0.24em]"
        >
          Kathmandu
        </span>
      </div>

      <div
        data-intro-fade
        className="relative flex justify-center items-center grow"
      >
        <span data-intro-logo className="inline-block">
          <Logo className="h-12 sm:h-16" />
        </span>
      </div>

      <div data-intro-fade className="relative">
        <div className="flex justify-between items-end gap-6">
          <span
            data-intro-meta
            className="pb-2 text-white/45 text-xs uppercase tracking-[0.24em]"
          >
            Loading experience
          </span>
          <span className="flex items-baseline font-medium font-mono text-white text-6xl sm:text-8xl leading-none tracking-tight">
            <span data-intro-count className="tabular-nums">
              000
            </span>
            <span className="ml-1 text-white/40 text-2xl sm:text-3xl">%</span>
          </span>
        </div>
        <div className="relative bg-white/12 mt-5 rounded-full w-full h-px overflow-hidden">
          <div
            data-intro-bar
            className="absolute inset-0 bg-linear-to-r from-electric to-violet-brand"
          />
        </div>
      </div>
    </div>
  );
};
