/**
 * Device capability tiers for the WebGL scenes.
 *
 * Every canvas on the site used to hard-code the same `dpr={[1, 1.75]}` and
 * `antialias: true`. On a retina laptop that means rendering ~3x the pixels of
 * the CSS box *with* MSAA on an integrated GPU — enough to drop the whole page
 * (Lenis smooth scroll and GSAP ScrollTriggers included) below 60fps, which is
 * what reads as scroll jank rather than "the canvas is slow".
 *
 * Tiering is a heuristic, deliberately: WebGL exposes no honest performance
 * signal. Core count and `deviceMemory` are the cheapest proxies available and
 * both are stable for the life of the page, so this is computed once per canvas
 * mount and never re-read.
 */

export type PerfTier = "low" | "mid" | "high";

let cached: PerfTier | null = null;

export function perfTier(): PerfTier {
  if (typeof window === "undefined") return "mid";
  if (cached) return cached;

  const cores = navigator.hardwareConcurrency ?? 4;
  // Chromium-only, and quantised to 0.25/0.5/1/2/4/8. Absent elsewhere.
  const memory =
    (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  const width = window.innerWidth;
  const dpr = window.devicePixelRatio || 1;

  if (cores <= 4 || memory <= 4 || width < 640) {
    cached = "low";
  } else if (cores <= 8 || memory <= 8 || width < 1536 || dpr > 2) {
    // Most laptops land here: 8 physical threads, 8GB, a 1440–1512px viewport.
    cached = "mid";
  } else {
    cached = "high";
  }
  return cached;
}

/**
 * DPR ceiling per tier. Below ~1.25 the additive-blended point clouds start to
 * shimmer, so `low` still renders at 1.25 rather than a flat 1.
 */
export function canvasDpr(): [number, number] {
  const tier = perfTier();
  if (tier === "low") return [1, 1.25];
  if (tier === "mid") return [1, 1.5];
  return [1, 1.75];
}

/**
 * Shared WebGL context options. MSAA is dropped below the top tier — at these
 * pixel ratios the points and lines are already supersampled, so the visual
 * difference is marginal and the fill-rate saving is not.
 */
export function glProps() {
  return {
    antialias: perfTier() === "high",
    alpha: true,
    powerPreference: "high-performance" as const,
    // Nothing here reads the drawing buffer back; letting the browser discard
    // it after compositing frees a full-screen buffer per canvas.
    preserveDrawingBuffer: false,
  };
}

/** Scales a "high tier" budget (particles, lattice points) down per tier. */
export function budget(high: number): number {
  const tier = perfTier();
  if (tier === "low") return Math.round(high * 0.4);
  if (tier === "mid") return Math.round(high * 0.7);
  return high;
}

/** True when the visitor has asked for reduced motion. SSR-safe. */
export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
