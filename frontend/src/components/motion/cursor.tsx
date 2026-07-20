"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import gsap from "gsap";

/**
 * Custom cursor accent. Renders alongside the native cursor (never replaces
 * it), desktop-pointer only, disabled under prefers-reduced-motion.
 *
 * Layers: a dot tracking the pointer almost exactly, a comet trail easing in
 * behind it, a ring that lags and swells over anything interactive, and — on
 * click — a ripple with a small spark burst.
 *
 * What is deliberately *not* here is the old bounding-box snap, where the ring
 * morphed onto the hovered element's rect. That single feature caused every
 * bug in this component:
 *
 * - the rect was measured once on hover, so Lenis's momentum scrolling left it
 *   floating over stale coordinates a frame later;
 * - the workaround for that was to drop the snap on any scroll event, so the
 *   ring flickered between shapes whenever the page moved under a link;
 * - it ran `closest()` inside `mousemove`, on every event;
 * - and a hovered node being removed (route change, dialog close) left the ring
 *   locked onto a detached element forever.
 *
 * Nothing here reads layout, so there is no geometry to go stale and no reason
 * to react to scrolling at all.
 */

const TRAIL = 4;
const SPARKS = 6;

/** Elements that grow the ring, in addition to [data-cursor-label]. */
const INTERACTIVE =
  "a, button, [role='button'], summary, label, [data-cursor-label]";

/** Text-entry fields, where the native I-beam is the useful signal. */
const TEXT_FIELD = "input, textarea, select, [contenteditable='true']";

export function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const ripple = useRef<HTMLDivElement>(null);
  const trail = useRef<(HTMLDivElement | null)[]>([]);
  const sparks = useRef<(HTMLDivElement | null)[]>([]);
  const pathname = usePathname();
  /** Set by the effect so the route-change reset can reach into it. */
  const reset = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const dotEl = dot.current;
    const ringEl = ring.current;
    const labelEl = label.current;
    const rippleEl = ripple.current;
    if (!dotEl || !ringEl || !labelEl || !rippleEl) return;
    const trailEls = trail.current.filter(Boolean) as HTMLDivElement[];
    const sparkEls = sparks.current.filter(Boolean) as HTMLDivElement[];

    // GSAP owns `transform` on these, so centring has to happen through GSAP
    // too — a Tailwind -translate-1/2 would be overwritten on the first tween.
    const layers = [dotEl, ringEl, rippleEl, ...trailEls, ...sparkEls];
    gsap.set(layers, { xPercent: -50, yPercent: -50 });
    gsap.set([...trailEls, ...sparkEls, rippleEl], { opacity: 0 });

    const dotX = gsap.quickTo(dotEl, "x", { duration: 0.06, ease: "power3" });
    const dotY = gsap.quickTo(dotEl, "y", { duration: 0.06, ease: "power3" });
    const ringX = gsap.quickTo(ringEl, "x", { duration: 0.28, ease: "power3" });
    const ringY = gsap.quickTo(ringEl, "y", { duration: 0.28, ease: "power3" });
    const squashX = gsap.quickTo(ringEl, "scaleX", { duration: 0.25 });
    const squashY = gsap.quickTo(ringEl, "scaleY", { duration: 0.25 });
    const spin = gsap.quickTo(ringEl, "rotation", { duration: 0.25 });

    // Each trail dot lags a little more than the one before it. quickTo reuses
    // one tween per property instead of allocating a new one every frame.
    const trailTo = trailEls.map((el, i) => ({
      x: gsap.quickTo(el, "x", { duration: 0.16 + i * 0.08, ease: "power2" }),
      y: gsap.quickTo(el, "y", { duration: 0.16 + i * 0.08, ease: "power2" }),
      fade: gsap.quickTo(el, "opacity", { duration: 0.3 }),
    }));

    let hovered: Element | null = null;
    let visible = false;
    let pressed = false;
    let mouseX = 0;
    let mouseY = 0;
    let lastX = 0;
    let lastY = 0;
    let speed = 0;

    /** Single place that writes the ring's resting size and the dot's state. */
    const applyState = () => {
      const active = hovered !== null;
      gsap.to(ringEl, {
        width: active ? 58 : 34,
        height: active ? 58 : 34,
        borderColor: "rgba(255,255,255,1)",
        backgroundColor: active
          ? "rgba(255,255,255,0.12)"
          : "rgba(255,255,255,0)",
        opacity: visible ? (active ? 1 : 0.75) : 0,
        duration: 0.32,
        ease: "power3.out",
        overwrite: "auto",
      });
      gsap.to(dotEl, {
        scale: pressed ? 0.55 : active ? 0.4 : 1,
        opacity: visible ? (active ? 0.5 : 1) : 0,
        duration: 0.22,
        ease: "power3.out",
        overwrite: "auto",
      });
    };

    const setHovered = (el: Element | null) => {
      if (el === hovered) return;
      hovered = el;
      const text = el
        ? ((el as HTMLElement).closest<HTMLElement>("[data-cursor-label]")
            ?.dataset.cursorLabel ?? "")
        : "";
      labelEl.textContent = text;
      gsap.to(labelEl, {
        opacity: text ? 1 : 0,
        scale: text ? 1 : 0.85,
        duration: 0.22,
        ease: "power3.out",
        overwrite: "auto",
      });
      applyState();
    };

    /* Delegated pointerover/out rather than a `closest()` call per mousemove.
       The browser already knows when the pointer crosses an element boundary;
       recomputing it 120 times a second was pure overhead. */
    const onOver = (e: PointerEvent) => {
      const target = e.target as Element | null;
      if (!target?.closest) return;
      // Over a text field the native caret is what the visitor needs to see.
      if (target.closest(TEXT_FIELD)) {
        visible = false;
        setHovered(null);
        applyState();
        return;
      }
      if (!visible) {
        visible = true;
        applyState();
      }
      setHovered(target.closest(INTERACTIVE));
    };

    const onMove = (e: PointerEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      dotX(mouseX);
      dotY(mouseY);
      trailTo.forEach((t) => {
        t.x(mouseX);
        t.y(mouseY);
      });
      ringX(mouseX);
      ringY(mouseY);
      if (!visible) {
        visible = true;
        applyState();
      }
    };

    // Velocity squash on a ticker, not in the move handler: the easing is then
    // frame-based and keeps relaxing after the pointer stops.
    const onTick = () => {
      // A hovered node can be removed without ever firing pointerout — route
      // changes and closing dialogs both do it. Catching it here is one cheap
      // containment check per frame and needs no observers.
      if (hovered && !hovered.isConnected) setHovered(null);

      const dx = mouseX - lastX;
      const dy = mouseY - lastY;
      lastX = mouseX;
      lastY = mouseY;
      speed = Math.hypot(dx, dy);

      // The trail is a speed cue: invisible at rest, brightest on a fast flick.
      trailTo.forEach((t, i) => {
        t.fade(
          visible && !hovered
            ? Math.min(speed / 26, 1) * (1 - i / TRAIL) * 0.8
            : 0,
        );
      });

      if (hovered) {
        // Round while parked on a target — a stretched ring over a button
        // reads as a glitch rather than as speed.
        squashX(1);
        squashY(1);
        return;
      }
      const stretch = Math.min(speed / 140, 0.28);
      squashX(1 + stretch);
      squashY(1 - stretch * 0.7);
      if (speed > 1.5) spin((Math.atan2(dy, dx) * 180) / Math.PI);
    };

    /* Click feedback: a ripple ring expanding from the click point, plus a
       short spark burst. Both are fire-and-forget `fromTo`s seeded at the
       current pointer position, so rapid clicking restarts them cleanly
       instead of queueing. */
    const onDown = () => {
      pressed = true;
      applyState();

      gsap.fromTo(
        rippleEl,
        { x: mouseX, y: mouseY, scale: 0.2, opacity: 0.85 },
        { scale: 1, opacity: 0, duration: 0.6, ease: "power2.out" },
      );

      sparkEls.forEach((el, i) => {
        // Fan the sparks evenly, then bias the whole burst along the direction
        // of travel so a click mid-flick throws them the way the hand is going.
        const angle =
          (i / SPARKS) * Math.PI * 2 + Math.atan2(mouseY - lastY, mouseX - lastX);
        const reach = 26 + Math.min(speed, 30);
        gsap.fromTo(
          el,
          { x: mouseX, y: mouseY, scale: 1, opacity: 0.9 },
          {
            x: mouseX + Math.cos(angle) * reach,
            y: mouseY + Math.sin(angle) * reach,
            scale: 0,
            opacity: 0,
            duration: 0.5,
            ease: "power3.out",
          },
        );
      });

      // NB: no scale tween on the ring here. The velocity squash on the ticker
      // owns scaleX/scaleY and writes them every frame, so a press-scale would
      // be overwritten within one tick. The dot's pinch plus the ripple and
      // sparks carry the click on their own.
    };

    const onUp = () => {
      pressed = false;
      applyState();
    };

    const onLeave = (e: PointerEvent) => {
      // relatedTarget is null only when the pointer genuinely leaves the
      // window; it is the element being entered for any in-page crossing.
      if (e.relatedTarget) return;
      visible = false;
      setHovered(null);
      applyState();
    };

    const hardReset = () => {
      hovered = null;
      pressed = false;
      labelEl.textContent = "";
      gsap.set(labelEl, { opacity: 0, scale: 0.85 });
      gsap.set([...trailEls, ...sparkEls, rippleEl], { opacity: 0 });
      applyState();
    };
    reset.current = hardReset;

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerover", onOver, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    document.addEventListener("pointerout", onLeave, { passive: true });
    gsap.ticker.add(onTick);

    return () => {
      reset.current = null;
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerover", onOver);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.removeEventListener("pointerout", onLeave);
      gsap.ticker.remove(onTick);
      gsap.killTweensOf([...layers, labelEl]);
    };
  }, []);

  // A client-side navigation swaps the whole page out from under the pointer.
  useEffect(() => {
    reset.current?.();
  }, [pathname]);

  // NOTE: deliberately siblings at the document root rather than children of a
  // positioned wrapper. `mix-blend-difference` blends against the nearest
  // stacking context, and a `fixed z-[100]` wrapper *is* one — the layers would
  // blend against an empty transparent box (i.e. vanish) instead of the page.
  return (
    <>
      {/* Comet trail — pure white so difference-blending guarantees contrast */}
      {Array.from({ length: TRAIL }).map((_, i) => (
        <div
          key={`trail-${i}`}
          aria-hidden="true"
          ref={(el) => {
            trail.current[i] = el;
          }}
          className="z-[100] top-0 left-0 fixed bg-white opacity-0 rounded-full pointer-events-none mix-blend-difference"
          style={{ width: 7 - i * 1.2, height: 7 - i * 1.2 }}
        />
      ))}

      {/* Click sparks */}
      {Array.from({ length: SPARKS }).map((_, i) => (
        <div
          key={`spark-${i}`}
          aria-hidden="true"
          ref={(el) => {
            sparks.current[i] = el;
          }}
          className="z-[100] top-0 left-0 fixed bg-white opacity-0 rounded-full size-1 pointer-events-none mix-blend-difference"
        />
      ))}

      {/* Click ripple */}
      <div
        aria-hidden="true"
        ref={ripple}
        className="z-[100] top-0 left-0 fixed opacity-0 border border-white rounded-full size-20 pointer-events-none mix-blend-difference"
      />

      <div
        aria-hidden="true"
        ref={ring}
        className="z-[100] top-0 left-0 fixed flex justify-center items-center opacity-0 border border-white rounded-full size-[34px] pointer-events-none mix-blend-difference"
      >
        <span
          ref={label}
          className="opacity-0 font-display font-semibold text-[10px] text-white uppercase tracking-[0.14em] whitespace-nowrap"
        />
      </div>

      <div
        aria-hidden="true"
        ref={dot}
        className="z-[100] top-0 left-0 fixed bg-white opacity-0 rounded-full size-1.5 pointer-events-none mix-blend-difference"
      />
    </>
  );
}
