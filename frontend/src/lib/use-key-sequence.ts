"use client";

import { useEffect, useRef } from "react";

/** Fields where a keystroke is the visitor's text, not a command to us. */
const TEXT_FIELD = "input, textarea, select, [contenteditable='true']";

/**
 * Fires `onMatch` once `sequence` has been typed in order, anywhere on the page.
 *
 * Matching runs on a rolling index rather than a growing buffer: advance while
 * keys match, and on a miss re-test the failing key against position 0 so a
 * fumbled `cconverge` still resolves.
 *
 * `sequence` must be referentially stable — declare it at module scope. It is
 * an effect dependency, and a fresh array per render would resubscribe (and
 * reset progress) on every keystroke.
 */
export const useKeySequence = (
  sequence: readonly string[],
  onMatch: () => void,
) => {
  // Held in a ref so a caller passing an inline arrow doesn't resubscribe.
  const handler = useRef(onMatch);
  handler.current = onMatch;

  useEffect(() => {
    let at = 0;

    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as Element | null;
      if (target?.closest?.(TEXT_FIELD)) return;
      // A held modifier means this is a shortcut (⌘R, ctrl+C), not typing.
      if (event.ctrlKey || event.metaKey || event.altKey) return;

      const key = event.key.toLowerCase();
      if (key === sequence[at]) {
        at += 1;
        if (at === sequence.length) {
          at = 0;
          handler.current();
        }
        return;
      }
      at = key === sequence[0] ? 1 : 0;
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [sequence]);
};
