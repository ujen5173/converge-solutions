# Converge Solutions Company Website

A CMS-editable company website for **Converge Solutions**: Next.js 15 frontend, Strapi 5 headless CMS, with GSAP scroll animations, a Three.js hero, Tailwind CSS v4 + shadcn/ui, and PostHog-ready analytics.

## Repository layout

```
├── cms/        Strapi 5 (TypeScript, PostgreSQL) content API + admin panel
└── frontend/   Next.js 15 (App Router, TypeScript, Tailwind v4, shadcn/ui)
```

Both apps use **pnpm**. There is no root `package.json` — run commands from inside `cms/` or `frontend/`.

## Quick start

Requires Node.js 20+, pnpm 10+, and a **PostgreSQL database**. Any managed provider works (Supabase, Neon, RDS, Railway); there is no SQLite fallback, and the CMS refuses to boot without a reachable database rather than silently coming up on an empty one.

**1. Configure the CMS**

```bash
cd cms
cp .env.example .env
```

Fill in the secrets (the file explains how to generate them) and your database connection. If your provider signs its certificates with a private CA — Supabase does — point `DATABASE_SSL_CA_FILE` at the root certificate so TLS stays fully verified. Supabase's is vendored at `cms/config/certs/supabase-prod-ca-2021.crt` and wired up by default.

**2. Start the CMS** (port 1337):

```bash
pnpm install
pnpm run develop
```

On first run the CMS **seeds itself** with the full demo content (services, portfolio, blog, jobs, testimonials, FAQs, page copy) and grants the public role read access — no manual content setup needed. Visit `http://localhost:1337/admin` and create your admin account.

**3. Create an API token**

The forms authenticate their writes, so the frontend needs one. In the admin: **Settings → API Tokens → Create new API Token**

- **Token type: Custom** — never "Full access". This token is used from a public form handler; a full-access token would undo every route and permission restriction in the CMS at once.
- Permissions: `job-application.create`, `contact-submission.create`, `upload.upload`

**4. Start the frontend** (port 3000):

```bash
cd frontend
cp .env.example .env.local     # paste the API token into STRAPI_API_TOKEN
pnpm install
pnpm run dev
```

Open `http://localhost:3000`.

> The frontend also works **without** the CMS running — every content getter falls back to the bundled seed content (`frontend/src/lib/content/seed-data.ts`). CMS content wins whenever Strapi is reachable, refreshed via ISR every 60 seconds.

## Editing content

All page copy lives in Strapi (`http://localhost:1337/admin`):

- **Collections**: Services, Projects (portfolio), Articles (blog) + Categories/Authors, Testimonials, FAQ Items, Jobs
- **Inboxes** (write-only over REST, read them in the admin): Contact Submissions, Job Applications
- **Single types**: Global (contact info, socials, footer), Homepage, About Page, Careers Page, Privacy Policy, Terms of Service

Both form endpoints require the API token — the public role is never granted `create` on them, and `cms/src/index.ts` actively revokes it on every boot if it was ever ticked by hand. Neither collection has a REST route that returns entries at all.

## Environment variables

**Frontend** — copy `frontend/.env.example` to `frontend/.env.local`:

| Variable                   | Purpose                                             | Default                    |
| -------------------------- | --------------------------------------------------- | -------------------------- |
| `NEXT_PUBLIC_STRAPI_URL`   | Strapi base URL                                     | `http://localhost:1337`    |
| `STRAPI_API_TOKEN`         | Server-only token for form writes and CV uploads    | _(required for forms)_     |
| `NEXT_PUBLIC_SITE_URL`     | Canonical site URL (SEO/sitemap)                    | `http://localhost:3000`    |
| `TRUSTED_PROXY_HOPS`       | Reverse proxies in front of Next, for rate limiting | `0`                        |
| `NEXT_PUBLIC_POSTHOG_KEY`  | PostHog project key — analytics off when empty      |                            |
| `NEXT_PUBLIC_POSTHOG_HOST` | PostHog host                                        | `https://us.i.posthog.com` |

**CMS** — copy `cms/.env.example` to `cms/.env`. Beyond the generated secrets and database connection, note:

| Variable               | Purpose                                                           | Default                 |
| ---------------------- | ----------------------------------------------------------------- | ----------------------- |
| `FRONTEND_URLS`        | Browser origins allowed to call the REST API (CORS)               | `http://localhost:3000` |
| `UPLOAD_MAX_BYTES`     | Max CV / cover letter size                                        | `10485760` (10MB)       |
| `DATABASE_SSL_CA_FILE` | Path to the provider's root CA, for full certificate verification |                         |

`FRONTEND_URLS` must name the real site origin in production. It defaults to localhost only, so the API fails closed from a browser until it's set.

## Design & motion

- **Hybrid theme**: light content sections with deep-navy gradient bands (hero, stats, CTA, footer); electric-blue → violet brand gradient; Space Grotesk + Inter.
- **Three.js hero**: 2,400 scattered particles converge into a linked network sphere on load (the brand story in motion), locally repel the cursor, drift with pointer parallax, and recede on scroll.
- **Three.js everywhere**: floating wireframe polyhedra behind every interior page hero and a two-layer particle wave in the CTA bands all lazy-loaded, visibility-gated (canvases unmount off-screen), and DPR-capped.
- **GSAP**: masked word-by-word headline reveal, magnetic CTA buttons, 3D tilt cards with cursor-tracking glare, a custom trailing cursor (desktop only, native cursor preserved), scroll-progress bar, page-transition fades, a self-drawing process timeline, ScrollTrigger reveals/parallax, and animated stat counters.
- **Section choreography**: a 3D book page-turn transition on every navigation (a branded leaf hinged at the left edge rotates open in perspective, casting a sliding shadow), a pinned horizontal-scroll services showcase whose panels scale/brighten as they ride in (ScrollTrigger `containerAnimation`), a parallax three-column testimonial wall, a particle data-stream behind the stats band, an interactive category-tabbed tech explorer, and directional reveal variants (up/left/right/scale/blur) used across sections.
- **Careers interactivity**: a 3-question "Find your fit" role matcher that scores live openings (traits inferred from job data, so it survives CMS edits), a rotating "Now hiring" headline, instant job filtering, and a hiring-process timeline.
- **About page**: a Three.js point-cloud globe with Kathmandu pulsing at its center and animated packet arcs to client regions, a scroll-drawn company timeline (gradient spine + traveling dot + alternating milestone cards, CMS-editable), 3D flip cards for the leadership team (hover on desktop, tap on touch), and tilt-interactive value tiles.
- **UX**: Lenis smooth scrolling with scroll-to-top on navigation, a header that hides on scroll-down and returns on scroll-up, back-to-top button, instant client-side job filtering on the careers page (search + department/type/location), and infinite marquees for the client strip and tech stack. Every animation is gated behind `prefers-reduced-motion` and pointer-type checks.
- **SEO**: per-page metadata from CMS fields, `sitemap.xml`, `robots.txt`, Organization/Article/FAQ JSON-LD.

## Company profile (seed content)

The seeded brand is a Kathmandu-based software company (HQ: Naikap, Chandragiri, Kathmandu, Nepal) with flagship case studies including a multi-tenant KIOSK banking platform (cash + cheque deposit hardware integration) and a full gym automation system each with an eqvista-style "approach" narrative on its portfolio page.

## Production builds

```bash
cd cms && npm run build && npm run start        # CMS
cd frontend && npm run build && npm run start   # Frontend
```

Build the frontend with the CMS running so pages prerender with live content; content updates afterward flow through ISR (60 s revalidation).
