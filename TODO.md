# Outstanding Work — Converge Solutions

Last updated 2026-07-21, after the hardening pass. Original audit findings are
tracked by their ID (A1, C4, …) so they can be traced back.

## Verified working

Both apps run against the live Supabase database:

- `cd cms && pnpm run develop` → admin on `http://localhost:1337/admin`, content seeded.
- `cd frontend && pnpm run dev` → site on `http://localhost:3000`, all 16 routes return 200.
- `frontend`: `tsc --noEmit`, `eslint`, `prettier --check`, `next build` — all clean.
- `cms`: `tsc --noEmit`, `prettier --check` — clean.

Security posture confirmed by live request against the running CMS:

| Check                                      | Result                              |
| ------------------------------------------ | ----------------------------------- |
| `GET /api/contact-submissions`             | 404 — no such route exists          |
| `GET /api/job-applications`                | 404 — no such route exists          |
| `GET /api/upload/files`                    | 403                                 |
| `POST /api/contact-submissions` (no token) | 403                                 |
| `POST /api/upload` with a PDF (no token)   | 403                                 |
| `POST /api/upload` with a `.exe`           | 400 — rejected by the upload guard  |
| CORS from `https://evil.example`           | no `Access-Control-Allow-Origin`    |
| CORS from `http://localhost:3000`          | allowed                             |
| Database TLS                               | verified against pinned Supabase CA |

---

## Fixed in this pass

**A1 — Dead search index.** `search-index.ts` deleted along with the
`searchEntries` prop. The layout no longer makes five CMS round-trips per render
for a feature with no UI.

**A2 — CMS didn't typecheck.** Types regenerated, and the two real bugs the
stale types were masking are fixed. The significant one: `discardOrphans` was a
method on the controller object, but Strapi types _every_ controller property as
a Koa handler — so it never typechecked, and would have been reachable as a
route handler if anything pointed at it by name. It is now a module-level
function taking `strapi` explicitly.

**A3 — CMS never booted since the Postgres migration.** It boots. Two blockers
were found and fixed:

- Supabase signs database certificates with a private root CA that isn't in
  Node's trust store, so the connection died with `SELF_SIGNED_CERT_IN_CHAIN`.
  Rather than the usual `rejectUnauthorized: false` — which keeps the wire
  encrypted but accepts _any_ certificate, on a connection carrying applicants'
  personal data — Supabase's root CA is vendored at
  `cms/config/certs/supabase-prod-ca-2021.crt` and loaded via the new
  `DATABASE_SSL_CA_FILE`. Its SHA-256 was verified against the root the pooler
  actually presents. Full verification is on.
- `DATABASE_URL` in `.env` had a password one character shorter than
  `DATABASE_PASSWORD` — a copy-paste truncation. It was rebuilt from the
  verified discrete fields.

**A4 / D2 — Documentation.** README and CLAUDE.md rewritten: PostgreSQL not
SQLite, pnpm not npm, the API token is mandatory rather than "not required", and
the CA/CORS/upload variables are documented. Stale `package-lock.json` files
removed from both apps; `notes.md` deleted.

**B1 — Missing env vars.** `NEXT_PUBLIC_SITE_URL`, `TRUSTED_PROXY_HOPS`, and the
PostHog pair added to `frontend/.env.example`, with the consequence of omitting
each spelled out.

**B2 — Unvalidated `jobSlug`.** The controller now looks the slug up in the job
collection and rejects an unknown one, and takes the job title from the CMS
rather than the form so a renamed role doesn't leave stale titles in the inbox.

**B4 — Empty `next.config.ts`.** `images.remotePatterns` now derives from
`NEXT_PUBLIC_STRAPI_URL`.

**B5 — No error boundaries.** `app/error.tsx` and `app/global-error.tsx` added.

**C1 — Rate limiter bypass.** `clientIp()` no longer trusts `x-forwarded-for`
blindly. It prefers platform headers a client cannot forge
(`x-vercel-forwarded-for`, `cf-connecting-ip`, `true-client-ip`,
`fly-client-ip`), and otherwise counts `TRUSTED_PROXY_HOPS` in from the _right_
of the chain. Default 0, so a direct-to-Node deployment ignores the header
rather than trusting it.

**C3 — No bot protection.** Both forms carry a honeypot field and a render
timestamp (`lib/bot-check.ts`, `components/sections/bot-fields.tsx`). Submissions
faster than 2s or older than 12h are dropped. The careers form checks _before_
uploading, so an automated submission never writes a file. Both report success
to the caller — telling a bot which check caught it is free tuning data.

**C5 — No security headers.** `next.config.ts` now sets CSP,
`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`,
`Permissions-Policy` and HSTS, and drops the `X-Powered-By` banner. Verified
present on a live response. `script-src` keeps `'unsafe-inline'` deliberately —
see the comment in that file for why a nonce isn't worth forcing every page off
ISR.

**C6 — PostHog consent.** PostHog now initialises with `persistence: "memory"`:
no cookies, no localStorage until the visitor accepts the banner. Declining opts
out of capturing entirely. No-op when the key is unset.

**C9 — No fetch timeouts.** 5s on reads, 30s on uploads. A hung CMS now falls
back to seed content instead of holding the render open.

**D1 — Lint warning.** Gone with A1.

**D3 — No CI.** `.github/workflows/ci.yml` runs format/lint/typecheck/build for
the frontend and format/typecheck for the CMS. It regenerates the Strapi types
and fails if the committed ones differ — the exact drift behind A2. The frontend
build runs with no CMS reachable, which proves the seed fallback still works.

**Also fixed along the way:** `cms/pnpm-workspace.yaml` had pnpm's placeholder
`"set this to true or false"` for every build script, which is not a boolean and
left them all blocked — including `sharp`, whose native binary the media library
needs. Uploads would have failed at runtime rather than at install.

---

## Remaining

### R1. Uploaded CVs are readable by anyone with the URL (was C4)

Unchanged, and this is the most significant open item. Strapi uses the local
upload provider, so `cms/public/uploads/` is served with no authentication.
Filenames are hashed and not enumerable, but every candidate's CV sits at a
permanent public URL, and anywhere that URL leaks it stays leaked.

This needs an infrastructure decision, not a code change. Options in order of
effort: Supabase Storage (already in the stack) or S3 with signed URLs; an auth
check in front of the uploads path; or accept it explicitly and pair it with R2.

### R2. No data retention policy (was C7)

Contact submissions and job applications accumulate indefinitely. No expiry, no
anonymisation, no deletion path for a subject request. Check what
`app/privacy-policy/page.tsx` promises and make the system able to honour it.

### R3. Nobody is notified when a form is submitted (was C8)

Both controllers write a row and return. The UI promises a reply "within one
business day" and "within three working days", which currently depends on
somebody opening the admin panel. Needs an email provider configured
(`@strapi/provider-email-nodemailer`) plus SMTP credentials — Strapi is
currently on the `sendmail` provider and warns about it on every boot.

### R4. Rate limiting is per-process (was C2)

`lib/rate-limit.ts` holds counters in a `Map`. C1 fixed the spoofing bypass, but
behind multiple instances the effective limit is still `limit × instances`, and
on serverless every cold start resets it. Needs Redis/Upstash or a WAF rule
before the numbers (5/hr contact, 3/hr careers) mean anything in production.

### R5. Seed content is duplicated (was B3)

`cms/src/seed-data.ts` and `frontend/src/lib/content/seed-data.ts` still hold the
same content for different purposes and can drift silently. A parity check in CI
would catch it; sharing one source would fix it.

### R6. Production deployment checklist (was C10)

- `FRONTEND_URLS` set to the real origin — it defaults to localhost, so the API
  fails closed from a browser until set.
- `NEXT_PUBLIC_SITE_URL` set, or the sitemap advertises localhost URLs.
- `TRUSTED_PROXY_HOPS` set to match the actual proxy depth (see C1).
- Every `tobemodified` in `cms/.env.example` replaced with fresh per-environment
  secrets.
- `STRAPI_API_TOKEN` created as **Custom**, never "Full access".
- Strapi admin (`/admin`) IP-restricted or behind a VPN if it shares a hostname
  with the public API.
- Rotate the Supabase database password — it was truncated in `.env` and has
  been handled locally during setup.
