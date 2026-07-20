# CLAUDE.md

Guidance for Claude Code when working in this repository.

## What this is

Marketing/company website for **Converge Solutions** (Kathmandu-based software company). Two independent apps in one repo:

```
cms/        Strapi 5 headless CMS  (TypeScript, SQLite, port 1337)
frontend/   Next.js 15 App Router  (TypeScript, Tailwind v4, port 3000)
```

There is **no root `package.json`** — run npm commands from inside `cms/` or `frontend/`.

## Commands

```bash
cd frontend && npm run dev     # Next dev server (turbopack)
cd frontend && npm run build   # production build (turbopack)
cd frontend && npm run lint    # eslint (flat config, eslint.config.mjs)

cd cms && npm run develop      # Strapi dev + admin at /admin
cd cms && npm run build
```

There is no test suite. Verify changes by running the dev server and exercising the page.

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

| Directory | Contents |
| --- | --- |
| `components/ui/` | shadcn/ui primitives — regenerate rather than hand-edit where possible |
| `components/motion/` | GSAP client wrappers (`Reveal`, `Magnetic`, `TiltCard`, `CountUp`, `HeroTitle`, cursor, scroll-progress, smooth-scroll, intro-loader) |
| `components/three/` | Three.js scenes. Each has a `*-canvas.tsx` (the scene) plus a thin wrapper that `dynamic(..., { ssr: false })`-imports it |
| `components/sections/` | Composed page sections (hero, showcases, carousels, explorers) |
| `components/layout/` | Header, footer |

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
- The CMS SQLite DB lives at `cms/.tmp/data.db` and is gitignored; deleting it re-triggers seeding.
- Lenis smooth scroll is active site-wide (`components/motion/smooth-scroll.tsx`). Anything that measures scroll position or pins with ScrollTrigger must account for it.
- `next.config.ts` is currently empty. If you introduce `next/image` for CMS-hosted media, it will need the Strapi host added under `images.remotePatterns`.
