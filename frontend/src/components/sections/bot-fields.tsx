"use client";

import { useState } from "react";

import { HONEYPOT_FIELD, TIMESTAMP_FIELD } from "@/lib/bot-check";

/**
 * The client half of the bot checks in `lib/bot-check.ts`: a decoy input and a
 * render timestamp.
 *
 * The timestamp is seeded in `useState` rather than read at render time so it
 * is fixed when the form first mounts in the browser, not re-read on every
 * re-render — and never taken from the server, whose render may be an hour-old
 * ISR cache entry that would fail the freshness check for everyone.
 */
export const BotFields = () => {
  const [renderedAt] = useState(() => Date.now());

  return (
    <div aria-hidden className="hidden">
      <label htmlFor={HONEYPOT_FIELD}>
        Leave this field empty
        <input
          id={HONEYPOT_FIELD}
          name={HONEYPOT_FIELD}
          type="text"
          tabIndex={-1}
          autoComplete="off"
          defaultValue=""
        />
      </label>
      <input type="hidden" name={TIMESTAMP_FIELD} defaultValue={renderedAt} />
    </div>
  );
};
