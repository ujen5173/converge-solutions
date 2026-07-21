/**
 * The egg registry — the hunt's single source of truth.
 *
 * Framework-neutral on purpose: no React import, no `"use client"`. Server
 * components import `TOTAL` and `EGGS` to render copy ("we hid ten things"),
 * and either of those would break that — a client-module export read from the
 * server is a client reference rather than the number, and Next rejects a
 * module reachable from the server that so much as imports a hook, whether or
 * not it calls one. The React binding lives in `use-eggs.ts` instead.
 *
 * Everything the hidden layer needs to agree on lives here: what the eggs are,
 * which have been found, and how a component announces a find. The tracker page
 * (`/hidden`), the terminal's `eggs` command, and the find toast all read this
 * same store, so none of them can drift out of sync with the others.
 *
 * Progress is per-browser (localStorage) and deliberately not sent anywhere.
 * The prize is a code the visitor quotes to us themselves — there is no reason
 * for us to be recording who is playing.
 */

export type Egg = {
  id: string;
  /** Shown once found. */
  name: string;
  /** Shown while locked: enough to be solvable, not enough to be free. */
  hint: string;
  /** Shown once found, so the page also records how it was done. */
  solution: string;
  /** Passphrase eggs live outside JS reach and are redeemed in the terminal. */
  passphrase?: string;
};

/**
 * Passphrases are rot13'd in the bundle. Not security — anyone who wants them
 * can have them — just enough that a ctrl-F through the JS doesn't spoil the
 * hunt for someone who was only curious. Decoding it is its own small win.
 */
const rot13 = (s: string) =>
  s.replace(/[a-z]/g, (c) =>
    String.fromCharCode(((c.charCodeAt(0) - 97 + 13) % 26) + 97),
  );

export const EGGS: readonly Egg[] = [
  {
    id: "console",
    name: "The console signature",
    hint: "Engineers always look here first. We left something for them.",
    solution: "Opened devtools and called converge.help().",
  },
  {
    id: "terminal",
    name: "The hidden terminal",
    hint: "Type our name. Not into a box — just type it, on any page.",
    solution: "Typed `converge` on the page.",
  },
  {
    id: "konami",
    name: "The Konami code",
    hint: "Thirty lives, 1986, a Contra cartridge. Arrow keys, then two letters. If you know it, you already know it: ↑ ↑ ↓ ↓ ← → ← → B A.",
    solution: "↑ ↑ ↓ ↓ ← → ← → B A",
  },
  {
    id: "namaste",
    name: "A greeting from Kathmandu",
    hint: "How would you say hello to us in Nepali? Type it out.",
    solution: "Typed `namaste` on the page.",
  },
  {
    id: "blueprint",
    name: "Blueprint mode",
    hint: "The terminal can x-ray this page down to the boxes. Ask it for the drawing.",
    solution: "Ran `blueprint` in the terminal.",
  },
  {
    id: "comeback",
    name: "We noticed you left",
    hint: "Open another tab. Do something else for a moment. Then look back at this tab's title.",
    solution: "Switched away and came back — the tab title missed you.",
  },
  {
    id: "humans",
    name: "humans.txt",
    hint: "Before robots.txt there was a file for the people who built the site. Same folder.",
    solution: "Found /humans.txt and redeemed its passphrase.",
    passphrase: rot13("furecn"),
  },
  {
    id: "security",
    name: "security.txt",
    hint: "RFC 9116. Where a researcher looks first to report a vulnerability responsibly.",
    solution: "Found /.well-known/security.txt and redeemed its passphrase.",
    passphrase: rot13("orynl"),
  },
  {
    id: "source",
    name: "The comment in the source",
    hint: "Ctrl+U. The oldest trick on the web, and we honoured it near the top.",
    solution: "Read the HTML source comment and redeemed its passphrase.",
    passphrase: rot13("onfrpnzc"),
  },
  {
    id: "header",
    name: "The response header",
    hint: "The page body is not the only thing the server sends you. Check the network tab — the document response, not the payload.",
    solution:
      "Read the X-Converge-Hint response header and redeemed its passphrase.",
    passphrase: rot13("fhzzvg"),
  },
];

export const TOTAL = EGGS.length;

const BY_ID = new Map(EGGS.map((egg) => [egg.id, egg]));
export const getEgg = (id: string) => BY_ID.get(id);

/** Quoted back to us in an application — see `/hidden`. */
export const COMPLETION_CODE = "CONVERGE-SUMMIT-0545";

const KEY = "converge-eggs";
export const EGG_EVENT = "converge:egg";

/** Stable identity matters: useSyncExternalStore compares snapshots by ===. */
const EMPTY: readonly string[] = [];

/** Egg id → epoch ms when it was found. `0` means "found, time unknown". */
type Log = Record<string, number>;

let log: Log | null = null;
/** Derived from `log`, cached so the snapshot identity only changes on write. */
let ids: readonly string[] | null = null;
const listeners = new Set<() => void>();

const rank = (id: string) => EGGS.findIndex((e) => e.id === id);

/** Chronological, falling back to registry order for the migrated entries. */
const order = (l: Log): readonly string[] =>
  Object.keys(l).sort((a, b) => l[a] - l[b] || rank(a) - rank(b));

/**
 * Accepts both storage formats. v1 was a bare `string[]` with no timings; those
 * entries migrate to `0` rather than to `Date.now()`, because stamping an old
 * find with today's date would invent a run history that never happened.
 */
const normalise = (parsed: unknown): Log => {
  const out: Log = {};
  if (Array.isArray(parsed)) {
    for (const id of parsed) {
      if (typeof id === "string" && BY_ID.has(id)) out[id] = 0;
    }
  } else if (parsed && typeof parsed === "object") {
    for (const [id, at] of Object.entries(parsed as Record<string, unknown>)) {
      if (BY_ID.has(id) && typeof at === "number" && Number.isFinite(at)) {
        out[id] = at;
      }
    }
  }
  return out;
};

const readLog = (): Log => {
  if (log) return log;
  try {
    log = normalise(JSON.parse(window.localStorage.getItem(KEY) ?? "null"));
  } catch {
    // Private mode or disabled storage: the hunt works, it just forgets.
    log = {};
  }
  return log;
};

const snapshot = (): readonly string[] => {
  if (typeof window === "undefined") return EMPTY;
  if (!ids) ids = order(readLog());
  return ids;
};

/** Server render has no storage, so it always renders the all-locked state. */
export const getServerFound = (): readonly string[] => EMPTY;

/** One-shot read for callers outside React — the console API, mainly. */
export const getFound = snapshot;

export const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};

/** A finisher's run, for the summit form. */
export type Run = {
  order: { id: string; name: string; at: number }[];
  firstAt: number;
  lastAt: number;
  /** Null when any timing is unknown (a run started before timings existed). */
  durationMs: number | null;
};

export const getRun = (): Run => {
  const l = readLog();
  const seq = snapshot().map((id) => ({
    id,
    name: BY_ID.get(id)?.name ?? id,
    at: l[id] ?? 0,
  }));
  const timed = seq.filter((e) => e.at > 0);
  const firstAt = timed.length ? timed[0].at : 0;
  const lastAt = timed.length ? timed[timed.length - 1].at : 0;
  return {
    order: seq,
    firstAt,
    lastAt,
    durationMs:
      timed.length === seq.length && seq.length > 1 ? lastAt - firstAt : null,
  };
};

/**
 * Records a find. Returns true only the first time, so callers can fire
 * confetti on the discovery without repeating it on every later trigger.
 */
export const findEgg = (id: string): boolean => {
  if (typeof window === "undefined" || !BY_ID.has(id)) return false;
  const current = readLog();
  if (id in current) return false;

  log = { ...current, [id]: Date.now() };
  ids = order(log);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(log));
  } catch {
    // Not persisted; still counted for this session.
  }
  listeners.forEach((fn) => fn());
  window.dispatchEvent(new CustomEvent(EGG_EVENT, { detail: id }));
  return true;
};

/** Redeems a passphrase from one of the files. Returns the egg it unlocked. */
export const redeem = (word: string): Egg | null => {
  const cleaned = word.trim().toLowerCase();
  if (!cleaned) return null;
  const egg = EGGS.find((e) => e.passphrase === cleaned);
  if (!egg) return null;
  findEgg(egg.id);
  return egg;
};
