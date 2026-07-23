# CLAUDE.md

Guidance for Claude Code when working in this repository.

## What this is

Marketing/company website for **Converge Solutions** (Kathmandu-based software company). Two independent apps in one repo:

```
frontend/       Next.js 15 App Router  (TypeScript, Tailwind v4, port 3000)
sanity-studio/  Sanity Studio v3       (TypeScript, the content CMS)
```

Content lives in **Sanity** (project `v0etj5lk`, dataset `production`); the frontend reads it via GROQ. Public forms (contact, job application, summit) email their submissions via **Resend** — no visitor data is stored. There is **no root `package.json`** — run commands from inside `frontend/` or `sanity-studio/`. Both use **pnpm**; there is no npm lockfile, so `npm install` produces a different tree.

> History: the site was previously backed by a Strapi 5 CMS in `cms/`. That app was migrated to Sanity and removed (see `PLAN.md` / `MIGRATION_LOG.md` and the `sanity-studio/scripts/` one-time migration harness). It's recoverable from git history if ever needed.

## Commands

```bash
cd frontend && pnpm run dev          # Next dev server (turbopack)
cd frontend && pnpm run build        # production build (turbopack)
cd frontend && pnpm run lint         # eslint (flat config, eslint.config.mjs)
cd frontend && pnpm run typecheck    # tsc --noEmit
cd frontend && pnpm run format       # prettier --write

cd sanity-studio && pnpm run dev     # Sanity Studio locally
cd sanity-studio && pnpm run deploy  # deploy Studio to sanity.studio
```

There is no test suite. Verify changes by running the dev server and exercising the page.

Prettier is configured at the repo root (`.prettierrc.json`) and covers both apps — `sanity-studio` overrides to single quotes and a 100-column width to match Sanity's generated code.

## The content model — read this before touching data flow

Every page is server-rendered from Sanity content with a **bundled-seed fallback**:

- `frontend/src/lib/sanity.ts` — server-only read client + `sanityFetch()`, which returns `null` on any error (Sanity down, auth, timeout). It never throws. Reads use `useCdn`, `perspective: 'published'`, and 60s ISR. The read token is **server-only** (never `NEXT_PUBLIC_`), so nothing about Sanity reaches the client bundle.
- `frontend/src/lib/content.ts` — one getter per content type. Each runs a GROQ query and falls back to `frontend/src/lib/content/seed-data.ts` when the result is null/empty.
- `frontend/src/lib/types.ts` — shared TS types; the GROQ projections normalize Sanity's shape back to these.
- `frontend/src/lib/portable-text.ts` — serializes Sanity Portable Text (`blockContent`) back to a **Markdown string**, so `content` stays a string and the `<Markdown>` renderer + seed fallback both work.

**Consequence: the frontend must render correctly with the CMS stopped.** When adding a field, add it in three places or the fallback path breaks:

1. `sanity-studio/schemas/documents/<type>.ts` (and `sanity-studio/schemas/objects/*.ts` for embedded/array objects)
2. `frontend/src/lib/types.ts`
3. `frontend/src/lib/content/seed-data.ts`

Then project the field in the relevant `content.ts` GROQ query — Sanity returns only what you ask for. Shape gotchas the projections handle: `slug` is a Sanity slug object → project `"slug": slug.current`; `job.type` is stored as `employmentType`; references (`project.service`, `article.category`/`author`) are dereferenced with `->`.

Pages set `export const revalidate = 60` (ISR). Keep that on new routes.

## Forms

Public forms (`src/app/{contact,careers,hidden}/actions.ts`) are server actions that email submissions via `frontend/src/lib/email.ts` (`sendFormEmail`, Resend). No CMS, no database — the CV/cover letter go out as attachments. Each action keeps its rate limit (`lib/rate-limit`), bot check (`looksAutomated` + `<BotFields />`), and server-side field/file validation. `sendFormEmail` returns a boolean; on failure (missing `RESEND_API_KEY`, unverified domain) the form shows its "email us directly" fallback. Requires `RESEND_API_KEY` + a verified `FORM_FROM` domain (see `.env.example`).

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

- Sanity reads are **server-side only** (in async Server Components), so the browser CSP needs no Sanity `connect-src`. The read token must stay server-only — never prefix it `NEXT_PUBLIC_`.
- Rich text is Portable Text in Sanity but the frontend renders Markdown — `portable-text.ts` serializes it. If you add a new block style/mark to `schemas/objects/blockContent.ts`, teach `portable-text.ts` about it too or it degrades to plain text.
- Lenis smooth scroll is active site-wide (`components/motion/smooth-scroll.tsx`). Anything that measures scroll position or pins with ScrollTrigger must account for it.
- `next.config.ts` sets a CSP. Anything that loads from a new origin (a font host, an embed, an analytics script) must be added to the matching directive or the browser will silently block it. `cdn.sanity.io` is already allowed in `img-src`/`remotePatterns` for CMS images (e.g. author/team `userImage`).
- Public forms carry hidden bot fields (`components/sections/bot-fields.tsx`). A new form needs `<BotFields />` and a `looksAutomated(formData)` check, or it is the unprotected one.
- `sanity-studio/scripts/` is the one-time Strapi→Sanity migration harness (kept for provenance). It expects a running Strapi and is not part of the live site — don't wire it into the app.
