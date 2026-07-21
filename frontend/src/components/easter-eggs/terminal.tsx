"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { EGGS, findEgg, redeem, TOTAL } from "@/lib/eggs";
import { useEggs } from "@/lib/use-eggs";
import { kathmanduTime } from "./console-signature";
import { useWindowBox } from "./use-window-box";

type Tone = "in" | "out" | "accent" | "error";
type Line = { id: number; tone: Tone; text: string };

const PAGES: Record<string, string> = {
  "/": "the homepage",
  "/about": "who we are",
  "/services": "what we do",
  "/portfolio": "what we shipped",
  "/blog": "what we think",
  "/careers": "come work with us",
  "/testimonials": "what clients say",
  "/faq": "questions we get a lot",
  "/contact": "start a conversation",
};

const BANNER = [
  "converge terminal — v1.0.0",
  "you found the thing that isn't in the nav.",
  "`help` lists commands. `eggs` shows the hunt. Esc closes.",
];

const TONE_CLASS: Record<Tone, string> = {
  in: "text-white/90",
  out: "text-white/55",
  accent: "text-[#60a5fa]",
  error: "text-[#f87171]",
};

let nextId = 0;
const line = (tone: Tone, text: string): Line => ({
  id: (nextId += 1),
  tone,
  text,
});

/**
 * The hidden terminal — the deepest of the eggs, reached by typing `converge`
 * on any page or calling `converge.terminal()` from the console.
 *
 * It is a real navigator, not a prop: `cd` and the page shortcuts push through
 * the Next router, so a visitor who prefers a keyboard can drive the entire
 * site from here. That is the joke landing as a feature.
 *
 * Mounted only once opened (see `easter-eggs/index.tsx`), so none of this is in
 * the bundle a first-time visitor parses.
 */
export const Terminal = ({ onClose }: { onClose: () => void }) => {
  const router = useRouter();
  const found = useEggs();
  const {
    box,
    maximized,
    shaded,
    startMove,
    startResize,
    toggleMax,
    toggleShade,
    nudge,
  } = useWindowBox();
  const [lines, setLines] = useState<Line[]>(() =>
    BANNER.map((text, i) => line(i === 0 ? "accent" : "out", text)),
  );
  const [value, setValue] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  /** -1 means "composing a new line"; 0+ indexes back through `history`. */
  const [seek, setSeek] = useState(-1);

  const input = useRef<HTMLInputElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const restoreFocus = useRef<Element | null>(null);

  const print = useCallback((entries: [Tone, string][]) => {
    setLines((prev) => [...prev, ...entries.map(([t, s]) => line(t, s))]);
  }, []);

  const go = useCallback(
    (path: string) => {
      router.push(path);
      onClose();
    },
    [router, onClose],
  );

  const run = useCallback(
    (raw: string) => {
      // Not `input` — that name is the ref for the DOM field in this scope.
      const entered = raw.trim();
      if (!entered) return;

      setHistory((prev) => [entered, ...prev]);
      setLines((prev) => [...prev, line("in", `$ ${entered}`)]);

      const [cmd, ...args] = entered.split(/\s+/);
      const arg = args.join(" ");

      switch (cmd.toLowerCase()) {
        case "help":
          print([
            ["accent", "navigation"],
            ["out", "  ls                 list the pages of this site"],
            [
              "out",
              "  cd <page>          go there (`cd about`, `cd /careers`)",
            ],
            ["out", "  hire               shortcut to careers — we are hiring"],
            ["out", "  contact            shortcut to the contact page"],
            ["out", ""],
            ["accent", "about us"],
            ["out", "  whoami             what this site can tell about you"],
            ["out", "  stack              what this site is built with"],
            ["out", "  namaste            a greeting from Kathmandu"],
            ["out", "  date               our local time (UTC+05:45)"],
            ["out", ""],
            ["accent", "the hunt"],
            ["out", "  eggs               your progress, and what's left"],
            ["out", "  unlock <word>      redeem a passphrase you found"],
            ["out", "  blueprint          x-ray the layout of this page"],
            ["out", ""],
            ["accent", "other"],
            ["out", "  clear              wipe the scrollback"],
            ["out", "  exit               close the terminal"],
            ["out", ""],
            [
              "out",
              "  a few more exist. the obvious guesses are the right ones.",
            ],
          ]);
          break;

        case "ls":
          print(
            Object.entries(PAGES).map(([path, note]) => [
              "out",
              `  ${path.padEnd(16)}${note}`,
            ]),
          );
          break;

        case "cd":
        case "open": {
          if (!arg) {
            print([["error", "cd: needs a page. try `ls` first."]]);
            break;
          }
          const path = arg.startsWith("/") ? arg : `/${arg}`;
          if (!(path in PAGES)) {
            print([["error", `cd: no such page: ${arg}`]]);
            break;
          }
          print([["accent", `→ ${path}`]]);
          go(path);
          break;
        }

        case "hire":
        case "careers":
        case "jobs":
          print([["accent", "the correct instinct. → /careers"]]);
          go("/careers");
          break;

        case "contact":
          print([["accent", "→ /contact"]]);
          go("/contact");
          break;

        case "whoami": {
          const { innerWidth: w, innerHeight: h } = window;
          const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
          print([
            ["out", "  a visitor with devtools reflexes. specifically:"],
            ["out", `  viewport   ${w}×${h} @ ${window.devicePixelRatio}x`],
            ["out", `  timezone   ${tz}`],
            ["out", `  cores      ${navigator.hardwareConcurrency ?? "?"}`],
            ["out", `  language   ${navigator.language}`],
            [
              "out",
              "  none of this leaves your browser — it is read live, not stored.",
            ],
          ]);
          break;
        }

        case "stack":
          print([
            ["out", "  next.js 15 · app router, server components by default"],
            ["out", "  typescript · strict"],
            ["out", "  tailwind v4 · configured in css, no config file"],
            ["out", "  gsap + lenis · motion and smooth scroll"],
            ["out", "  three.js · via react-three-fiber, lazy and dpr-capped"],
            ["out", "  strapi 5 · headless cms, with a bundled seed fallback"],
            ["out", ""],
            [
              "accent",
              "  that fallback means this page renders fine with the cms switched off.",
            ],
          ]);
          break;

        case "namaste":
        case "hello":
        case "hi":
          findEgg("namaste");
          print([
            ["accent", "  नमस्ते 🙏"],
            ["out", `  it is ${kathmanduTime()} in Kathmandu.`],
            ["out", "  we are UTC+05:45. the 45 is not a rounding error."],
          ]);
          break;

        case "date":
        case "time":
          print([["out", `  ${kathmanduTime()} — Kathmandu (UTC+05:45)`]]);
          break;

        case "eggs":
        case "hunt": {
          print([
            [
              "accent",
              `  ${found.length} of ${TOTAL} found — full board at /hidden`,
            ],
            ["out", ""],
            ...EGGS.map((egg): [Tone, string] =>
              found.includes(egg.id)
                ? ["accent", `  [x] ${egg.name}`]
                : ["out", `  [ ] ???`],
            ),
            ["out", ""],
            ["out", "  `cd /hidden` for the hints. `unlock <word>` to redeem."],
          ]);
          break;
        }

        case "unlock": {
          if (!arg) {
            print([
              ["error", "  unlock: needs a passphrase."],
              ["out", "  some eggs are in files, not on pages. go read them."],
            ]);
            break;
          }
          const egg = redeem(arg);
          print(
            egg
              ? [
                  ["accent", `  ✓ unlocked — ${egg.name}`],
                  ["out", `  ${found.length + 1} of ${TOTAL}.`],
                ]
              : [
                  ["error", `  that is not one of ours: ${arg}`],
                  ["out", "  passphrases are single words, lowercase."],
                ],
          );
          break;
        }

        case "blueprint": {
          findEgg("blueprint");
          const on = document.documentElement.classList.toggle("blueprint");
          print([
            [
              "accent",
              on
                ? "  blueprint on — every box on the page, outlined. run it again to stop."
                : "  blueprint off.",
            ],
          ]);
          break;
        }

        case "sudo":
          print([
            ["error", `  visitor is not in the sudoers file.`],
            ["out", "  this incident will be reported. (it will not.)"],
          ]);
          break;

        case "rm":
          print([
            ["error", "  nice try."],
            ["out", "  everything here is server-rendered. there is nothing"],
            ["out", "  in your browser worth deleting."],
          ]);
          break;

        case "coffee":
          print([
            ["out", "  ☕ brewing..."],
            ["error", "  418 — i'm a teapot"],
          ]);
          break;

        case "konami":
          print([
            ["out", "  up up down down left right left right b a"],
            ["out", "  close this first. it does not listen while you type."],
          ]);
          break;

        case "echo":
          print([["out", `  ${arg}`]]);
          break;

        case "clear":
          setLines([]);
          break;

        case "exit":
        case "quit":
        case "q":
          onClose();
          break;

        default:
          print([
            ["error", `  command not found: ${cmd}`],
            ["out", "  `help` lists what works."],
          ]);
      }
    },
    [print, go, onClose, found],
  );

  /* Focus in on mount, and hand focus back to whatever had it on unmount —
     the terminal can open over any page, including mid-form. */
  useEffect(() => {
    findEgg("terminal");
    restoreFocus.current = document.activeElement;
    input.current?.focus();
    return () => {
      const prev = restoreFocus.current;
      if (prev instanceof HTMLElement && prev.isConnected) prev.focus();
    };
  }, []);

  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines]);

  /* Escape lives on the document, not on the input: while the window is rolled
     up the input is unmounted, and a key handler attached to it would take the
     only keyboard route out of the terminal with it. */
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Rolling back down should return the caret to the prompt.
  useEffect(() => {
    if (!shaded) input.current?.focus();
  }, [shaded]);

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    // Escape is handled by the document listener above, for both states.
    if (event.key === "Enter") {
      run(value);
      setValue("");
      setSeek(-1);
      return;
    }

    // ↑/↓ walk the history the way a real shell does.
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      if (!history.length) return;
      event.preventDefault();
      const next =
        event.key === "ArrowUp"
          ? Math.min(seek + 1, history.length - 1)
          : seek - 1;
      setSeek(next);
      setValue(next < 0 ? "" : history[next]);
      return;
    }

    if (event.key === "Tab") {
      event.preventDefault();
      if (!value || value.includes(" ")) return;
      const hit = COMPLETIONS.find((c) => c.startsWith(value.toLowerCase()));
      if (hit) setValue(hit);
    }
  };

  /** Arrow keys resize the window while the corner grip has focus. */
  const onGripKey = (event: React.KeyboardEvent) => {
    const step = event.shiftKey ? 64 : 16;
    switch (event.key) {
      case "ArrowRight":
        nudge(step, 0);
        break;
      case "ArrowLeft":
        nudge(-step, 0);
        break;
      case "ArrowDown":
        nudge(0, step);
        break;
      case "ArrowUp":
        nudge(0, -step);
        break;
      default:
        return;
    }
    event.preventDefault();
  };

  /* A traffic light must not also start a window drag, so each stops the
     pointerdown before it reaches the title bar. */
  const light = (
    color: string,
    label: string,
    onClick: () => void,
    glyph: string,
  ) => (
    <button
      type="button"
      onClick={onClick}
      onPointerDown={(event) => event.stopPropagation()}
      /* Without this, double-clicking a light would also reach the title bar's
         double-click-to-maximise and undo what the button just did. */
      onDoubleClick={(event) => event.stopPropagation()}
      aria-label={label}
      title={label}
      className="group relative flex justify-center items-center rounded-full size-2.5 text-[8px] text-black/60 leading-none"
      style={{ background: color }}
    >
      <span className="opacity-0 group-hover:opacity-100 transition-opacity">
        {glyph}
      </span>
    </button>
  );

  return (
    /* data-lenis-prevent: Lenis owns the wheel site-wide, so without this a
       scroll over the terminal moves the page behind it. Set on the overlay so
       it covers the scrollback and the backdrop alike. */
    <div
      data-lenis-prevent
      className="z-[110] fixed inset-0 flex justify-center items-end sm:items-center bg-navy-950/70 backdrop-blur-sm p-0 sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      {/* Two layouts. With a box (desktop) the panel is absolutely positioned
          from state, which takes it out of the flex flow entirely and lets the
          resize corner track the pointer 1:1. Without one (mobile) it stays a
          CSS-laid-out bottom sheet. */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Converge terminal"
        className={`flex flex-col bg-navy-950/95 shadow-glow border border-white/15 overflow-hidden font-mono text-[13px] sm:rounded-xl ${
          box
            ? "absolute"
            : // Mobile keeps its CSS height, except when rolled up — a collapsed
              // sheet still holding 70vh of empty space reads as a broken panel.
              `w-full max-w-2xl ${shaded ? "" : "h-[70vh]"}`
        }`}
        style={
          box
            ? {
                left: box.x,
                top: box.y,
                width: box.w,
                height: shaded ? "auto" : box.h,
              }
            : undefined
        }
      >
        <div
          onPointerDown={box ? startMove : undefined}
          onDoubleClick={box ? toggleMax : undefined}
          className={`flex items-center gap-2 bg-white/[0.04] px-4 py-2.5 border-white/10 ${
            shaded ? "" : "border-b"
          } ${box ? "cursor-grab active:cursor-grabbing select-none" : ""}`}
        >
          {light("#f87171", "Close terminal", onClose, "✕")}
          {light(
            "#fbbf24",
            shaded ? "Expand terminal" : "Collapse terminal",
            toggleShade,
            "–",
          )}
          {light(
            "#34d399",
            maximized ? "Restore terminal" : "Maximize terminal",
            toggleMax,
            maximized ? "❐" : "▢",
          )}
          <p className="flex-1 text-white/40 text-xs text-center truncate">
            visitor@converge — ~
          </p>
          <button
            type="button"
            onClick={onClose}
            onPointerDown={(event) => event.stopPropagation()}
            aria-label="Close terminal"
            className="text-white/40 hover:text-white text-xs transition-colors"
          >
            esc
          </button>
        </div>

        {!shaded && (
          <>
            <div
              ref={scroller}
              className="flex-1 space-y-0.5 px-4 py-3 overflow-y-auto leading-6"
            >
              {lines.map((l) => (
                <p
                  key={l.id}
                  className={`whitespace-pre-wrap break-words ${TONE_CLASS[l.tone]}`}
                >
                  {l.text}
                </p>
              ))}
            </div>

            <div className="flex items-center gap-2 px-4 py-3 border-white/10 border-t">
              <span aria-hidden="true" className="text-[#60a5fa]">
                $
              </span>
              <input
                ref={input}
                value={value}
                onChange={(event) => setValue(event.target.value)}
                onKeyDown={onKeyDown}
                spellCheck={false}
                autoComplete="off"
                autoCapitalize="off"
                aria-label="Terminal input"
                className="flex-1 bg-transparent text-white/90 placeholder:text-white/25 outline-none"
                placeholder="help"
              />
            </div>

            {box && (
              <button
                type="button"
                onPointerDown={startResize}
                onKeyDown={onGripKey}
                aria-label="Resize terminal (arrow keys, hold shift for larger steps)"
                title="Drag to resize"
                className="right-0 bottom-0 absolute p-1 text-white/25 hover:text-white/60 focus-visible:text-white cursor-nwse-resize outline-none"
              >
                <svg
                  viewBox="0 0 12 12"
                  className="size-3"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  aria-hidden="true"
                >
                  <path d="M11 5 5 11M11 9l-2 2" />
                </svg>
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
};

/** Tab-completion targets — the commands worth finishing for someone. */
const COMPLETIONS = [
  "help",
  "ls",
  "cd",
  "hire",
  "contact",
  "whoami",
  "stack",
  "namaste",
  "date",
  "eggs",
  "unlock",
  "blueprint",
  "clear",
  "exit",
];

export default Terminal;
