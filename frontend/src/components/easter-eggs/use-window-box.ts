"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type Box = { x: number; y: number; w: number; h: number };

const KEY = "converge-terminal-size";

const DEFAULT_W = 672; // matches the old max-w-2xl
const DEFAULT_H = 416; // matches the old sm:h-[26rem]
const MIN_W = 340;
const MIN_H = 200;

/** Breathing room kept between the window and the viewport edge. */
const EDGE = 12;
/** How much of the title bar must stay on screen, so it is always grabbable. */
const KEEP = 120;

/**
 * Below this the terminal is a full-width bottom sheet laid out by CSS, and
 * this hook stays inert (`box` is null). Dragging a floating window around a
 * phone screen is worse than not being able to.
 */
const FLOATS = "(min-width: 640px) and (pointer: fine)";

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(Math.max(v, lo), Math.max(lo, hi));

/**
 * Window geometry for the terminal: drag to move, drag the corner to resize,
 * maximise, and roll up into the title bar.
 *
 * Position and size are state rather than CSS because a flex-centred panel
 * resizes symmetrically — drag the corner 100px right and the edge follows by
 * 50, which reads as broken. Anchoring the panel at an explicit x/y makes the
 * corner track the pointer 1:1, and makes maximise and move fall out for free.
 *
 * Only the *size* is persisted. Position is re-centred on every open so a
 * window dragged to a corner of a large monitor can't reopen off-screen on a
 * small one.
 */
export const useWindowBox = () => {
  const [box, setBox] = useState<Box | null>(null);
  const [maximized, setMaximized] = useState(false);
  const [shaded, setShaded] = useState(false);

  /** Geometry to return to when un-maximising. */
  const restore = useRef<Box | null>(null);
  /** Mirrors `box` so pointer handlers read current geometry without redefining. */
  const latest = useRef<Box | null>(null);
  latest.current = box;

  const save = (b: Box) => {
    try {
      window.localStorage.setItem(KEY, JSON.stringify({ w: b.w, h: b.h }));
    } catch {
      // Storage unavailable — the window just opens at the default next time.
    }
  };

  useEffect(() => {
    if (!window.matchMedia(FLOATS).matches) return;

    let w = DEFAULT_W;
    let h = DEFAULT_H;
    try {
      const saved: unknown = JSON.parse(
        window.localStorage.getItem(KEY) ?? "null",
      );
      if (saved && typeof saved === "object") {
        const s = saved as Partial<Box>;
        if (typeof s.w === "number") w = s.w;
        if (typeof s.h === "number") h = s.h;
      }
    } catch {
      // Corrupt entry; fall through to the defaults.
    }

    w = clamp(w, MIN_W, window.innerWidth - EDGE * 2);
    h = clamp(h, MIN_H, window.innerHeight - EDGE * 2);
    setBox({
      x: Math.round((window.innerWidth - w) / 2),
      y: Math.round((window.innerHeight - h) / 2),
      w,
      h,
    });
  }, []);

  /**
   * Shared pointer-drag driver. Listeners go on `window`, not the handle, so a
   * fast drag that outruns the cursor doesn't drop the gesture the moment the
   * pointer leaves the 20px grip.
   */
  const drag = useCallback(
    (
      event: React.PointerEvent,
      step: (dx: number, dy: number, start: Box) => Box,
    ) => {
      const start = latest.current;
      if (!start) return;
      event.preventDefault();

      const sx = event.clientX;
      const sy = event.clientY;
      let last = start;

      const onMove = (ev: PointerEvent) => {
        last = step(ev.clientX - sx, ev.clientY - sy, start);
        setBox(last);
      };
      const onUp = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        save(last);
      };

      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
    },
    [],
  );

  const startResize = useCallback(
    (event: React.PointerEvent) => {
      setMaximized(false);
      setShaded(false);
      drag(event, (dx, dy, s) => ({
        ...s,
        w: clamp(s.w + dx, MIN_W, window.innerWidth - s.x - EDGE),
        h: clamp(s.h + dy, MIN_H, window.innerHeight - s.y - EDGE),
      }));
    },
    [drag],
  );

  const startMove = useCallback(
    (event: React.PointerEvent) => {
      if (maximized) return;
      drag(event, (dx, dy, s) => ({
        ...s,
        x: clamp(s.x + dx, KEEP - s.w, window.innerWidth - KEEP),
        y: clamp(s.y + dy, EDGE, window.innerHeight - 48),
      }));
    },
    [drag, maximized],
  );

  const toggleMax = useCallback(() => {
    const cur = latest.current;
    if (!cur) return;
    setShaded(false);

    if (maximized) {
      const back = restore.current ?? cur;
      setBox(back);
      setMaximized(false);
      save(back);
      return;
    }

    restore.current = cur;
    // Deliberately not saved: the maximised size shouldn't become the default.
    setBox({
      x: EDGE,
      y: EDGE,
      w: window.innerWidth - EDGE * 2,
      h: window.innerHeight - EDGE * 2,
    });
    setMaximized(true);
  }, [maximized]);

  const toggleShade = useCallback(() => setShaded((s) => !s), []);

  /** Keyboard resizing, for the grip when it has focus. */
  const nudge = useCallback((dw: number, dh: number) => {
    const cur = latest.current;
    if (!cur) return;
    const next: Box = {
      ...cur,
      w: clamp(cur.w + dw, MIN_W, window.innerWidth - cur.x - EDGE),
      h: clamp(cur.h + dh, MIN_H, window.innerHeight - cur.y - EDGE),
    };
    setMaximized(false);
    setBox(next);
    save(next);
  }, []);

  // A viewport that shrinks under the window (rotation, split screen, devtools
  // opening) would otherwise strand it partly or wholly out of reach.
  useEffect(() => {
    const onResize = () => {
      const cur = latest.current;
      if (!cur) return;

      if (maximized) {
        setBox({
          x: EDGE,
          y: EDGE,
          w: window.innerWidth - EDGE * 2,
          h: window.innerHeight - EDGE * 2,
        });
        return;
      }

      const w = clamp(cur.w, MIN_W, window.innerWidth - EDGE * 2);
      const h = clamp(cur.h, MIN_H, window.innerHeight - EDGE * 2);
      setBox({
        w,
        h,
        x: clamp(cur.x, KEEP - w, window.innerWidth - KEEP),
        y: clamp(cur.y, EDGE, window.innerHeight - 48),
      });
    };

    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [maximized]);

  return {
    box,
    maximized,
    shaded,
    startMove,
    startResize,
    toggleMax,
    toggleShade,
    nudge,
  };
};
