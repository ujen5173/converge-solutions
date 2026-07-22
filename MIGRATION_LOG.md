# Migration Log — Strapi → Sanity

Appended to by the migration agents. Newest entries at the bottom.

---

## Phase 0 — Preflight audit (main session)

**Date:** 2026-07-22
**Branch:** `migration/strapi-to-sanity` (off `main`)

### Source side — READY
| Check | Result |
| --- | --- |
| Strapi API (`localhost:1337`) | ✅ HTTP 200 |
| PostgreSQL (`:5432`) | ✅ listening |
| Read access to editorial types | ✅ public role, all readable |

**Source document counts (from live API):**

| Type | Count | | Type | Count |
| --- | --- | --- | --- | --- |
| articles | 7 | | jobs | 8 |
| authors | 4 | | testimonials | 8 |
| categories | 4 | | faq-items | 12 |
| services | 4 | | **collection subtotal** | **55** |
| projects | 8 | | singletons | 6 |
| | | | **TOTAL** | **61** |

### Target side — BLOCKED
| Check | Result |
| --- | --- |
| `sanity-studio/` | ❌ did not exist (now scaffolded locally, see Phase 1) |
| `~/.config/sanity` | ❌ absent — CLI never authenticated |
| `SANITY_*` env vars | ❌ none in environment or any `.env` |
| Network to sanity.io | ✅ reachable |

**No Sanity project exists.** No projectId, no dataset, no write token. Content migration
cannot begin: `@sanity/client` requires all three. Project creation is an interactive
OAuth flow that provisions a billable resource on the owner's account — it must be done
by a human, not an agent.

### Media / PII audit (queried directly against Postgres, read-only)

| Finding | Value |
| --- | --- |
| Total files in Strapi media library | **1** |
| Breakdown by MIME | `application/pdf` × 1 |
| Images anywhere in the CMS | **0** |
| `contact_submissions` rows | 1 |
| `job_applications` rows | 1 |
| `summit_applications` rows | 0 |

The single media file is the CV attached to the one job application — applicant PII, and a
*file*, not an image (so "preserve alt text" does not apply; PDFs have no alt text).

**API access to that data is denied even with the real `STRAPI_API_TOKEN`:**
- `GET /api/upload/files` → **403**
- `GET /api/{contact-submissions,job-applications,summit-applications}` → **404**

This matches `cms/src/index.ts`, which re-revokes write permissions on every boot and never
grants upload reads. PLAN.md **Q1 (exclude the three form-inbox types) is therefore forced,
not merely recommended** — the data is unreachable through the API. Retrieving it would
require direct Postgres + filesystem access, which was not authorized.

**Consequence for ground rule "upload every Strapi media file with alt text": there is
effectively nothing to upload.** Zero images exist. Pending an explicit decision to migrate
the one applicant CV as a `file` asset, no asset upload step will run.

### Markdown feature audit — the 3 richtext fields
(`articles.content`, `privacy_policies.content`, `terms_of_services.content`)

| Feature | Occurrences | Portable Text impact |
| --- | --- | --- |
| headings `#` | 9 | ✅ native in `blockContent` |
| bold `**` | 6 | ✅ `strong` decorator |
| numbered lists | 3 | ✅ native |
| bullet lists | 2 | ✅ native |
| inline code | **0** | n/a |
| fenced code blocks | **0** | n/a — see note |
| links `[]()` | **0** | n/a |
| images `![]()` | **0** | n/a |
| tables | **0** | n/a |
| blockquotes | **0** | n/a |

**Note:** the schema-writer flagged that fenced code blocks would silently flatten, since
`blockContent` defines no code type. Audited against real data: **zero code blocks exist in
any of the three fields**, so this does not affect the migration. It remains a latent gap if
editors add code blocks later — adding `@sanity/code-input` would close it.

---

## Phase 1 — Sanity schemas (agent: sanity-schema-writer)

**Commit:** `e060ea0` — `feat(sanity): add schemas for ...`
**Result: PASS**

Studio hand-scaffolded at `sanity-studio/` (`sanity@3.99.0`). **No remote Sanity project was
created**; `projectId` falls back to the literal `'placeholder'` so the build runs offline.

**22 schema types written**, one document per file:
- **8 objects:** `blockContent`, `seo`, `stat`, `feature`, `processStep`, `milestone`, `faq`, `teamMember`
- **14 documents:** `global`, `homepage`, `aboutPage`, `careersPage`, `privacyPolicy`,
  `termsOfService`, `author`, `category`, `article`, `service`, `project`, `job`,
  `testimonial`, `faqItem`
- **Not written (deliberate):** `contactSubmission`, `jobApplication`, `summitApplication` — Q1

### Verification (re-run independently in the main session, not taken on trust)
| Check | Result |
| --- | --- |
| `npm run build` | ✅ exit 0 — `✓ Build Sanity Studio (13455ms)` |
| `npx tsc --noEmit` | ✅ exit 0 |
| Types registered in `schemas/index.ts` | ✅ 22 |
| **`userImage` on `author`** | ✅ `documents/author.ts:30` |
| **`userImage` on `teamMember`** | ✅ `objects/teamMember.ts:35` |
| Commit scope | ✅ 29 files, all under `sanity-studio/`, 0 dependency files |
| Unrelated user WIP | ✅ 22 entries untouched, still uncommitted |

`userImage` in both places matches PLAN.md §7 exactly: `type: 'image'`,
`options: { hotspot: true }`, `alt` (string, **required**), `caption` (string).

### Deviations from PLAN.md, and open items
1. **`Rule.uri()` on the three social URL fields was not possible as written.** §3 specifies
   `Rule.uri({scheme:['http','https']})`, but those fields are `type: 'string'` and `.uri()`
   exists only on `UrlRule` — a genuine `tsc` error. Constraint reproduced via `Rule.custom`.
   Functionally equivalent; switch to `type: 'url'` if preferred.
2. **Q6 (singleton enforcement) not implemented** — schemas only. Nothing currently prevents
   an editor creating a second `homepage`. Does not block migration (the migrator writes
   fixed `_id`s regardless).
3. **§7's own caveat remains unverified**: whether a required `alt` blocks imageless author
   docs can only be checked in a running Studio against a real project.
4. `global.mapEmbedUrl` resolved as `type: 'text', rows: 2` (`rows` is text-only).

---

## Phases 2–6 — NOT STARTED

**Zero documents have been migrated. Nothing has been written to Sanity.**

Blocked on Phase 0 preconditions: a Sanity project, dataset, and write token must exist
before `content-migrator` can run. See PLAN.md §0.
