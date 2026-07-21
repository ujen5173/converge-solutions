/**
 * The console signature — first egg found, and the map to the rest.
 *
 * Anyone who opens devtools on a company site is, with high probability, an
 * engineer sizing us up. This prints a wordmark, a hiring pitch, and a
 * `converge` object with real callable methods, which is both the payoff and
 * the signpost to the on-page terminal and the Konami handler.
 *
 * The object talks to React through window events rather than imported state:
 * the console has no access to component scope, and a CustomEvent keeps the
 * dependency pointing one way (console → app) with nothing to clean up.
 */

import { EGGS, findEgg, getFound, TOTAL } from "@/lib/eggs";

const WORDMARK = String.raw`
 ██████╗ ██████╗ ███╗   ██╗██╗   ██╗███████╗██████╗  ██████╗ ███████╗
██╔════╝██╔═══██╗████╗  ██║██║   ██║██╔════╝██╔══██╗██╔════╝ ██╔════╝
██║     ██║   ██║██╔██╗ ██║██║   ██║█████╗  ██████╔╝██║  ███╗█████╗
██║     ██║   ██║██║╚██╗██║╚██╗ ██╔╝██╔══╝  ██╔══██╗██║   ██║██╔══╝
╚██████╗╚██████╔╝██║ ╚████║ ╚████╔╝ ███████╗██║  ██║╚██████╔╝███████╗
 ╚═════╝ ╚═════╝ ╚═╝  ╚═══╝  ╚═══╝  ╚══════╝╚═╝  ╚═╝ ╚═════╝ ╚══════╝`;

const BRAND = "color:#3b82f6;font-weight:bold";
const MUTED = "color:#94a3b8";
const CODE = "color:#8b5cf6;font-family:monospace";

/** Nepal runs at UTC+05:45 — the 45 is not a typo, and it is the whole joke. */
export const kathmanduTime = () =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kathmandu",
    hour: "2-digit",
    minute: "2-digit",
    weekday: "short",
  }).format(new Date());

export const TERMINAL_EVENT = "converge:terminal";

/** Guards against double-printing under React StrictMode's double effects. */
let printed = false;

export const installConsoleSignature = () => {
  if (printed) return;
  printed = true;

  console.log(`%c${WORDMARK}`, BRAND);
  console.log(
    "%cWe build software in Kathmandu. It is %c" +
      kathmanduTime() +
      "%c there right now.",
    MUTED,
    BRAND,
    MUTED,
  );
  console.log(
    `%cWe hid ${TOTAL} things in this website. This is one.\n` +
      "%cFind them all and you skip the first round of our interview process.\n" +
      "%cThe board: %cconvergesolutions.com/hidden",
    MUTED,
    MUTED,
    MUTED,
    BRAND,
  );
  console.log("%cType %cconverge.help()%c to go further.", MUTED, CODE, MUTED);

  const api = {
    help() {
      // Calling help is the deliberate act; merely opening devtools is not.
      findEgg("console");
      console.log(
        [
          "%cconverge%c — things that work here",
          "",
          "  converge.terminal()   open the on-page terminal",
          "  converge.eggs()       your progress on the hunt",
          "  converge.stack()      what this site is built with",
          "  converge.namaste()    a greeting, and the time in Kathmandu",
          "  converge.hire()       we are hiring; this takes you there",
          "",
          "  Not everything is in this list. The arrow keys still remember",
          "  1986, and the terminal knows more commands than it admits.",
        ].join("\n"),
        BRAND,
        MUTED,
      );
    },

    eggs() {
      const found = getFound();
      console.log(
        `%c${found.length} of ${TOTAL} found%c — the board, with hints: /hidden`,
        BRAND,
        MUTED,
      );
      console.table(
        EGGS.map((egg) => ({
          found: found.includes(egg.id) ? "✓" : "",
          egg: found.includes(egg.id) ? egg.name : "???",
          hint: found.includes(egg.id) ? "" : egg.hint,
        })),
      );
    },

    terminal() {
      window.dispatchEvent(new CustomEvent(TERMINAL_EVENT));
      console.log("%cTerminal open. Esc closes it.", MUTED);
    },

    stack() {
      console.table([
        { layer: "framework", choice: "Next.js 15 (App Router, RSC)" },
        { layer: "language", choice: "TypeScript, strict" },
        { layer: "styling", choice: "Tailwind v4 — CSS-first, no config file" },
        { layer: "motion", choice: "GSAP + Lenis" },
        { layer: "3d", choice: "three.js via react-three-fiber" },
        { layer: "content", choice: "Strapi 5, with a bundled seed fallback" },
        { layer: "rendering", choice: "ISR, 60s revalidate" },
      ]);
      console.log(
        "%cThe seed fallback means this page still renders with the CMS switched off.",
        MUTED,
      );
    },

    namaste() {
      console.log("%cनमस्ते 🙏", BRAND);
      console.log(
        `%cIt is ${kathmanduTime()} in Kathmandu (UTC+05:45 — the 45 is real).`,
        MUTED,
      );
    },

    hire() {
      console.log("%cGood. See you there.", BRAND);
      window.location.href = "/careers";
    },
  };

  Object.defineProperty(window, "converge", {
    value: Object.freeze(api),
    writable: false,
    configurable: true,
  });
};
