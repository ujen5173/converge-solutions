/**
 * Cheap bot filters for the public forms.
 *
 * Neither is a security control — a targeted script defeats both in a few
 * minutes. They exist because the traffic these forms actually attract is
 * commodity spam software that submits every form it finds without rendering
 * the page, and both checks are near-free to run and invisible to real users.
 *
 * The rate limiter is what bounds a determined attacker; this is what keeps the
 * inbox usable.
 */

/**
 * Name of the decoy input. Deliberately plausible — bots fill fields whose
 * names look meaningful, and skip ones called `honeypot`.
 */
export const HONEYPOT_FIELD = "website";

/** Name of the hidden field carrying the render timestamp. */
export const TIMESTAMP_FIELD = "renderedAt";

/**
 * Anything faster than this is not a person reading a form. Generous on
 * purpose: a fast typist with autofill can complete the contact form in a
 * couple of seconds, and rejecting a real submission is far worse than
 * accepting a spam one.
 */
const MIN_FILL_MS = 2000;

/**
 * Reject stale renders. A page left open for a day is a plausible human, but a
 * timestamp far in the past usually means a replayed capture.
 */
const MAX_AGE_MS = 12 * 60 * 60 * 1000;

/**
 * Returns true when the submission looks automated.
 *
 * Callers should respond exactly as they would to a success — telling a bot
 * which check caught it is free tuning data for whoever wrote it.
 */
export function looksAutomated(formData: FormData): boolean {
  // Hidden from users via CSS and `tabindex="-1"`, so anything in it was put
  // there by something parsing the DOM rather than looking at it.
  if (String(formData.get(HONEYPOT_FIELD) ?? "").trim() !== "") return true;

  const rendered = Number(formData.get(TIMESTAMP_FIELD));
  if (!Number.isFinite(rendered) || rendered <= 0) return true;

  const elapsed = Date.now() - rendered;
  // Negative elapsed means a forged or clock-skewed timestamp.
  if (elapsed < MIN_FILL_MS || elapsed > MAX_AGE_MS) return true;

  return false;
}
