"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";

import { useKeySequence } from "@/lib/use-key-sequence";
import { installConsoleSignature, TERMINAL_EVENT } from "./console-signature";
import { EggToast } from "./egg-toast";
import { KonamiBurst } from "./konami-burst";
import { Namaste } from "./namaste";
import { SummitOverlay } from "./summit-overlay";
import { TabTitle } from "./tab-title";

/**
 * The hidden layer. Three eggs, deliberately chained so finding one points at
 * the next: the console signature names the terminal, the Konami toast names
 * the terminal, and the terminal's `help` hints that it knows more than it
 * lists. /humans.txt is the fourth, for anyone who checks it out of habit.
 *
 * Rules these follow, because this is a marketing site before it is a toy:
 *
 * - Nothing here runs on the critical path. The terminal is code-split and
 *   mounted only once triggered, so a visitor who never finds it never
 *   downloads it.
 * - No trigger competes with real input — `useKeySequence` ignores keystrokes
 *   inside form fields and any press with a modifier held.
 * - The confetti degrades under `prefers-reduced-motion`.
 */

/** Typing this anywhere outside a form field opens the terminal. */
const OPEN_WORD = ["c", "o", "n", "v", "e", "r", "g", "e"] as const;

const Terminal = dynamic(
  () => import("./terminal").then((m) => m.Terminal),
  // ssr:false — it exists only in response to a keystroke, so there is no
  // markup worth rendering on the server.
  { ssr: false },
);

export const EasterEggs = () => {
  const [open, setOpen] = useState(false);

  // Block body on purpose: an expression body would hand whatever the
  // installer returns back to React as a cleanup function.
  useEffect(() => {
    installConsoleSignature();
  }, []);

  useKeySequence(
    OPEN_WORD,
    useCallback(() => setOpen(true), []),
  );

  // The console API can't reach component state, so `converge.terminal()`
  // arrives as an event instead.
  useEffect(() => {
    const onSummon = () => setOpen(true);
    window.addEventListener(TERMINAL_EVENT, onSummon);
    return () => window.removeEventListener(TERMINAL_EVENT, onSummon);
  }, []);

  return (
    <>
      <EggToast />
      <SummitOverlay />
      <KonamiBurst />
      <Namaste />
      <TabTitle />
      {open && <Terminal onClose={() => setOpen(false)} />}
    </>
  );
};
