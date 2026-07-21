# CLAUDE.md

Guidance for Claude Code when working in this repository.

## What this is

Marketing/company website for **Converge Solutions** (Kathmandu-based software company). Two independent apps in one repo:

```
cms/        Strapi 5 headless CMS  (TypeScript, PostgreSQL, port 1337)
frontend/   Next.js 15 App Router  (TypeScript, Tailwind v4, port 3000)
```

There is **no root `package.json`** — run commands from inside `cms/` or `frontend/`. Both apps use **pnpm**; there is no npm lockfile, so `npm install` will produce a different tree.

## Commands

```bash
cd frontend && pnpm run dev          # Next dev server (turbopack)
cd frontend && pnpm run build        # production build (turbopack)
cd frontend && pnpm run lint         # eslint (flat config, eslint.config.mjs)
cd frontend && pnpm run typecheck    # tsc --noEmit
cd frontend && pnpm run format       # prettier --write

cd cms && pnpm run develop           # Strapi dev + admin at /admin
cd cms && pnpm run build
cd cms && pnpm run typecheck
```

There is no test suite. Verify changes by running the dev server and exercising the page.

Prettier is configured at the repo root (`.prettierrc.json`) and covers both apps — the CMS overrides to single quotes and a 100-column width to match Strapi's generated code.

## The content model — read this before touching data flow

Every page is server-rendered from CMS content with a **bundled-seed fallback**:

- `frontend/src/lib/strapi.ts` — `fetchApi()` returns `null` on any error (CMS down, non-2xx, network). It never throws.
- `frontend/src/lib/content.ts` — one getter per content type. Each getter calls `fetchApi`, and falls back to `frontend/src/lib/content/seed-data.ts` when the result is null/empty.
- `frontend/src/lib/types.ts` — shared TS types for both sides.

**Consequence: the frontend must render correctly with the CMS stopped.** When adding a field, add it in three places or the fallback path breaks:

1. `cms/src/api/<type>/content-types/<type>/schema.json` (and `cms/src/components/shared/*.json` for repeatable components)
2. `frontend/src/lib/types.ts`
3. `frontend/src/lib/content/seed-data.ts`

New relations/components also need an explicit `populate[field]=true` in the relevant `content.ts` getter — Strapi 5 does not populate by default.

`cms/src/index.ts` seeds demo content on first boot and grants the public role read access, so a fresh clone needs no manual CMS setup.

Pages set `export const revalidate = 60` (ISR). Keep that on new routes.

## Frontend conventions

**Server by default.** Pages under `src/app/**` are async server components that `await` content getters. Only interactive/animated pieces are `"use client"`.

**Component layout:**

| Directory              | Contents                                                                                                                              |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `components/ui/`       | shadcn/ui primitives — regenerate rather than hand-edit where possible                                                                |
| `components/motion/`   | GSAP client wrappers (`Reveal`, `Magnetic`, `TiltCard`, `CountUp`, `HeroTitle`, cursor, scroll-progress, smooth-scroll, intro-loader) |
| `components/three/`    | Three.js scenes. Each has a `*-canvas.tsx` (the scene) plus a thin wrapper that `dynamic(..., { ssr: false })`-imports it             |
| `components/sections/` | Composed page sections (hero, showcases, carousels, explorers)                                                                        |
| `components/layout/`   | Header, footer                                                                                                                        |

**Motion rules — apply to every new animation:**

- Guard with `window.matchMedia("(prefers-reduced-motion: reduce)").matches` and render statically when it matches.
- Wrap GSAP in `gsap.context(() => {...})` inside `useLayoutEffect` and `return () => ctx.revert()`. Never leave a ScrollTrigger uncleaned.
- Three.js canvases must stay lazy (`ssr: false`), visibility-gated (unmount off-screen), and DPR-capped.
- Desktop-only interactions (custom cursor, magnetic hover, tilt) additionally check pointer type.

**Styling:** Tailwind v4, configured entirely in `src/app/globals.css` — there is no `tailwind.config`. Design tokens are CSS custom properties in `:root` / `.dark` exposed through `@theme inline`. Dark sections are opt-in bands: `className="dark band-dark"` on the section, not a global theme toggle. Custom utilities available: `.text-gradient`, `.band-dark`, `.grid-overlay`, `.shadow-glow`, `.marquee-*`, `.prose-converge`.

Use the tokens (`bg-card`, `text-muted-foreground`, `border-border`, `text-primary`) rather than raw palette colors, so light content sections and dark bands both work. Brand colors when you need them literally: `navy-950/900/800`, `electric`, `violet-brand`.

**Imports:** `@/*` → `frontend/src/*`. Icons come from `lucide-react`, usually via `components/icon.tsx` so CMS-authored icon names resolve dynamically.

## Gotchas

- Strapi 5 flattens responses — `fetchApi` returns `json.data` directly; there is no `attributes` wrapper.
- The CMS needs a reachable PostgreSQL database to boot — there is no SQLite fallback. Seeding runs once, guarded by a count of existing services; to re-seed, empty the content tables.
- Lenis smooth scroll is active site-wide (`components/motion/smooth-scroll.tsx`). Anything that measures scroll position or pins with ScrollTrigger must account for it.
- `next.config.ts` sets a CSP. Anything that loads from a new origin (a font host, an embed, an analytics script) must be added to the matching directive or the browser will silently block it.
- Both public forms carry hidden bot fields (`components/sections/bot-fields.tsx`). A new form needs `<BotFields />` and a `looksAutomated(formData)` check, or it is the unprotected one.
- Writes to Strapi need `STRAPI_API_TOKEN`; the public role has read-only access and `cms/src/index.ts` re-revokes write permissions on every boot.
