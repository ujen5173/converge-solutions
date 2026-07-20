import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Serialise JSON-LD for injection into a <script> tag.
 *
 * `JSON.stringify` leaves `<` intact, so CMS-authored text containing
 * `</script>` would close the tag early and everything after it would
 * parse as HTML — stored XSS via any editable field that reaches structured
 * data. Escaping the angle bracket plus U+2028/U+2029 (legal in JSON, but
 * line terminators in JS) makes the payload inert.
 */
export function jsonLdScript(data: unknown): string {
  return JSON.stringify(data).replace(
    /[<\u2028\u2029]/g,
    (c) =>
      ({ "<": "\\u003c", "\u2028": "\\u2028", "\u2029": "\\u2029" })[
        c
      ] ?? c,
  );
}
