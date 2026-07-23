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

## Phases 2–6 — status at end of Phase 1 (SUPERSEDED — kept for history)

> **This section was accurate when written and is now out of date.** It recorded the state
> before the Sanity project existed. Phase 2 began once project `v0etj5lk` (dataset
> `production`, private) was created and a write token was issued. See the per-type reports
> below for current state.

At the time of writing: zero documents migrated, blocked on Phase 0 preconditions
(a Sanity project, dataset, and write token). See PLAN.md §0.

---

## Phase 2 — `category` (agent: content-migrator)

**Date:** 2026-07-22
**Source:** `GET /api/categories`
**Result: PASS**

| Metric | Value |
| --- | --- |
| Source count (Strapi) | **4** |
| Target count (Sanity `count(*[_type=="category"])`) | **4** |
| Mismatches | 0 |
| Errors | 0 |

### `_id` mapping

| Strapi `id` | Strapi `documentId` | Sanity `_id` | slug |
| --- | --- | --- | --- |
| 1 | `ifi2yyn5m95vcen8imf0o8sv` | `category-1` | `cloud-infrastructure` |
| 2 | `v3jgcmjto7gyl5p0tpght2kd` | `category-2` | `engineering` |
| 3 | `egavqdsd0d4omjnxw7hkpt4w` | `category-3` | `strategy` |
| 4 | `dw089aj5ok6sn03oqz43kc0z` | `category-4` | `company-news` |

### Mismatches

None.

### Errors

None.

### Notes

- Written with `createOrReplace` in a single transaction — re-running converges rather than duplicating.
- All ids are published (no `drafts.*` prefix), per PLAN.md §8.2.
- **Supersedes the "Phases 2–6 — NOT STARTED" section above**, which was accurate when written.
  Phase 2 is now in progress: `category` is done, the other five leaf types are not.
- Reusable harness added at `sanity-studio/scripts/` — `npx tsx scripts/migrate.ts <type>`.
  `lib/strapi.ts` (paginated fetch), `lib/sanity.ts` (client + transaction), `lib/log.ts`
  (appends these report blocks), `lib/migration.ts` (per-type contract), `types/<type>.ts`
  (mappers), `types/index.ts` (registry). Adding a type = one mapper module + one registry line.
- Pagination was exercised against a multi-page collection (`faq-items` at `pageSize=5`):
  12 entries over 3 pages, matching `meta.pagination.total` — the runner does not assume one page.
- Dataset baseline before this run: `count(*[_type=="category"])` = 0; the only documents present
  were 12 `system.*` docs (`system.group`, `system.retention`), excluded from all counts.
- Read-back verification queried Sanity independently of the runner:
  `count(*[_type=="category"])` = **4**, `count(*[_type=="category" && _id in path("drafts.**")])` = **0**,
  and all four `slug` values are `{_type:'slug', current:'…'}` objects, not bare strings.

---

## Phase 2 — `author` (agent: content-migrator)

**Date:** 2026-07-22
**Source:** `GET /api/authors`
**Result: PASS**

| Metric | Value |
| --- | --- |
| Source count (Strapi) | **4** |
| Target count (Sanity `count(*[_type=="author"])`) | **4** |
| Mismatches | 0 |
| Errors | 0 |

### `_id` mapping

| Strapi `id` | Strapi `documentId` | Sanity `_id` | name |
| --- | --- | --- | --- |
| 1 | `l5v19y5h4a2fvy5fzbqfkq2i` | `author-1` | `Ujen Basi` |
| 2 | `kjo3lopjzqswfyig6aw5777y` | `author-2` | `Bhaibhav Baidhya` |
| 3 | `d2jochee79wufei2nnrjpw7x` | `author-3` | `Ashwesha Shrestha` |
| 4 | `ot1el1jo51rn9nfoyk6p3k9n` | `author-4` | `Sujit Ghale ` |

### Mismatches

None.

### Errors

None.

### Notes

- Written with `createOrReplace` in a single transaction — re-running converges rather than duplicating.
- All ids are published (no `drafts.*` prefix), per PLAN.md §8.2.
- `count(*[_type=="author" && defined(userImage)])` = **0** — the new `userImage` field (PLAN.md §7) is unset on every migrated author; the key is omitted entirely, not written as `null` or an empty object. Editors populate it later.
- `count(*[_type=="author" && _id in path("drafts.**")])` = 0.
- **`userImage` confirmed unset on all 4 documents.** Verified two ways: the aggregate GROQ
  count above, and by listing the stored keys of every author doc —
  `["_createdAt","_id","_rev","_type","_updatedAt","bio","name","role"]` for all four. The key
  is absent, not present-and-empty. This is the field PLAN.md §7 reserves for editors.
- Dataset baseline immediately before this run: `count(*[_type=="author"])` = **0**
  (`count(*[_type=="category"])` = 4, unchanged by this run — `category` was not touched).
- Read-back verification was also re-run **independently of the migration runner**, with a
  freshly constructed `@sanity/client` (`useCdn: false`): source `name`/`role`/`bio` compared
  byte-for-byte against the stored values for all 4 documents — **exact on all 12 field
  values**, including the apostrophe in `author-3.bio` ("Converge's"), the ampersand in
  `author-2.role` ("Founder & Director"), and the trailing space in `author-4.name`
  (`"Sujit Ghale "`). No non-ASCII characters exist in the source for this type.
- **Fidelity note — `author-4.name` is `"Sujit Ghale "`, with a trailing space in Strapi.**
  It was migrated verbatim rather than trimmed: the migration copies values, it does not
  clean them. Worth an editor fixing at the source or in the Studio.
- Harness change: `TypeMigration` gained an optional `verify(client)` hook, run after the
  write, for whole-type assertions a per-document diff structurally cannot make — a field
  that must *not* exist is invisible to a comparison against what the mapper produced. The
  two `count(...)` lines above come from that hook, so they are re-checked on every run
  rather than hand-typed. `category` re-verified unaffected (it declares no hook).

---

## Phase 2 — `service` (agent: content-migrator)

**Date:** 2026-07-22
**Source:** `GET /api/services`
**Result: PASS**

| Metric | Value |
| --- | --- |
| Source count (Strapi) | **4** |
| Target count (Sanity `count(*[_type=="service"])`) | **4** |
| Mismatches | 0 |
| Errors | 0 |

### `_id` mapping

| Strapi `id` | Strapi `documentId` | Sanity `_id` | slug |
| --- | --- | --- | --- |
| 1 | `oseb55ak81zxk2ezmcsckmsa` | `service-1` | `custom-software-development` |
| 2 | `fh5856lgen0yshpevasysvnx` | `service-2` | `it-consulting` |
| 3 | `gqxyxs7oj41jjhjjar3cfq4s` | `service-3` | `cloud-solutions` |
| 4 | `cdaffapq3uhz9s7gr6m6lr24` | `service-4` | `digital-transformation` |

### Mismatches

None.

### Errors

None.

### Notes

- Written with `createOrReplace` in a single transaction — re-running converges rather than duplicating.
- All ids are published (no `drafts.*` prefix), per PLAN.md §8.2.
- `count(*[_type=="service"])` = **4**.
- **`projects` omitted:** `count(*[_type=="service" && defined(projects)])` = **0**. The inverse relation (`service.projects`, `mappedBy: service`) was never populated from Strapi and never written; the frontend derives it with `*[_type=="project" && references(^._id)]` (PLAN.md §6.2).
- `count(*[_type=="service" && _id in path("drafts.**")])` = 0.
- **`_key` coverage:** 68/68 array-of-object items across 16 component array(s) carry a `_key`; 0 missing, 0 duplicated within an array. Keys are `String(strapiComponentId)` (PLAN.md §5.4) — deterministic, so re-running converges. 0 item(s) retain Strapi's `id` in the body.
- **`offerings` are primitives:** 24 item(s) checked, 0 non-string, 0 keyed — Sanity does not key primitive array members.
- **Item order** verified against a fresh Strapi read (not against mapper output): 20 array(s) matched source order element-for-element, comparing Strapi component `id` → Sanity `_key` and the item text.
- Per-document component array counts: `service-1`: benefits=6, processSteps=4, caseStudyResults=3, faqs=4, offerings=6; `service-2`: benefits=6, processSteps=4, caseStudyResults=3, faqs=4, offerings=6; `service-3`: benefits=6, processSteps=4, caseStudyResults=3, faqs=4, offerings=6; `service-4`: benefits=6, processSteps=4, caseStudyResults=3, faqs=4, offerings=6.
- **`seo` is unset on all 4 documents — and that is faithful.** Every source row has
  `seo: null` in Strapi (verified on the raw API response), so the key is omitted entirely
  rather than written as `null` or `{}`. If an editor later fills it in on the Strapi side,
  the mapper handles it: `{metaTitle, metaDescription}` with Strapi's component `id` dropped.
- **Component `_type` is written explicitly** (`feature`, `processStep`, `stat`, `faq`) on
  every array member, matching what Sanity Studio itself stores, so these arrays stay
  unambiguous if a second member type is ever added to the schema.
- Independent read-back, run **outside** the migration harness (a freshly constructed
  `@sanity/client`, `useCdn: false`, plus a raw `fetch` of `/api/services`): all 4 documents
  compared field-by-field against Strapi — 8 scalar fields, `slug`, `offerings`, and all
  4 component arrays per doc. **0 failures.** Checks included: every one of the 68 component
  items carries a `_key` exactly equal to its Strapi component row `id`, unique within its
  array; no item retains Strapi's `id` in the object body; all 24 `offerings` entries are
  plain strings; no `projects` key exists on any document; `count(*[_id in path("drafts.**")])`
  = 0 across the **whole dataset**, not just this type.
- `category` = 4 and `author` = 4 re-confirmed unchanged after this run — no previously
  migrated document was touched.
- The mapper is deterministic: two consecutive `--dry-run` invocations produced byte-identical
  output. Combined with `_key = String(strapiComponentId)`, a re-run is a true no-op in
  content terms rather than re-keying every array item (the failure mode random UUIDs cause).

**Harness change — read-back diff is now object-key-order-insensitive.**
The first execution of this run reported **FAIL with 16 mismatches**, one per component array.
Every one was spurious: Sanity returns object fields in its own order (alphabetical, `_`-prefixed
first), which is not the order the mapper wrote them, and `migrate.ts` compared with a plain
`JSON.stringify`. The stored values were byte-identical — e.g. `{"_key","_type","title",
"description","icon"}` written vs `{"_key","_type","description","icon","title"}` read back.
`category` and `author` never hit this because their fields are scalars plus a two-key `slug`.
Fixed by adding `stableStringify` to `scripts/lib/migration.ts` (sorts OBJECT keys, preserves
ARRAY element order, since element order is meaningful content per PLAN.md §5.4) and using it
for the generic diff. The dataset was **not** written twice into the log: the spurious FAIL
block was rolled back before the corrected re-run, verified with `git diff MIGRATION_LOG.md`
returning empty against the committed version. The 4 documents themselves were written by the
first execution and re-written idempotently by the second — the failure was in the report, not
in the data.

---

## Phase 2 — `job` (agent: content-migrator)

**Date:** 2026-07-22
**Source:** `GET /api/jobs`
**Result: PASS**

| Metric | Value |
| --- | --- |
| Source count (Strapi) | **8** |
| Target count (Sanity `count(*[_type=="job"])`) | **8** |
| Mismatches | 0 |
| Errors | 0 |

### `_id` mapping

| Strapi `id` | Strapi `documentId` | Sanity `_id` | slug |
| --- | --- | --- | --- |
| 1 | `leokper5wgefilbbro75bfe1` | `job-1` | `senior-full-stack-engineer` |
| 2 | `gn0ka20sy1pyeqgfv79k8b44` | `job-2` | `cloud-solutions-architect` |
| 3 | `dxc54befb8l62v80i0qbxqt7` | `job-3` | `devops-engineer` |
| 4 | `y2hjma8i8tuwy50d5m27tyas` | `job-4` | `flutter-mobile-engineer` |
| 5 | `lfi0ainmrgyytu4zpwbubumk` | `job-5` | `ui-ux-designer` |
| 6 | `dhhtslu7hfrnt7ru6fes2bop` | `job-6` | `technology-strategy-consultant` |
| 7 | `rr1df7aprk2da6wnwzdcqbno` | `job-7` | `engagement-manager` |
| 8 | `q6eh5te3meekerpupd44qg4o` | `job-8` | `qa-automation-engineer` |

### Mismatches

None.

### Errors

None.

### Notes

- Written with `createOrReplace` in a single transaction — re-running converges rather than duplicating.
- All ids are published (no `drafts.*` prefix), per PLAN.md §8.2.
- `count(*[_type=="job"])` = **8**.
- **Rename `type` → `employmentType` (PLAN.md Q2):** `count(*[_type=="job" && defined(type)])` = **0** — the old field name exists on no document. `count(*[_type=="job" && defined(employmentType)])` = **8**, matching the **8** Strapi row(s) with a non-null `type`; each value was also compared per document against its source.
- **`postedDate` byte-exact (PLAN.md §5.5):** 8/8 document(s) compared **as strings** against the Strapi source — no parsing to `Date`, so no local-zone off-by-one. Round-trip: `job-1` `2026-06-24` → `2026-06-24`; `job-2` `2026-06-10` → `2026-06-10`; `job-3` `2026-05-28` → `2026-05-28`; `job-4` `2026-06-15` → `2026-06-15`; `job-5` `2026-06-02` → `2026-06-02`; `job-6` `2026-05-19` → `2026-05-19`; `job-7` `2026-04-30` → `2026-04-30`; `job-8` `2026-06-15` → `2026-06-15`.
- **String arrays are primitives:** 104 item(s) across `responsibilities`/`requirements`/`niceToHave` checked — 0 non-string, 0 carrying a `_key`. Sanity does not key primitive array members (PLAN.md §5.3).
- **Item order** verified against a fresh Strapi read (not against mapper output): 24/24 array(s) matched source order element-for-element.
- Per-document array lengths: `job-1`: responsibilities=5, requirements=5, niceToHave=3; `job-2`: responsibilities=5, requirements=5, niceToHave=3; `job-3`: responsibilities=5, requirements=5, niceToHave=3; `job-4`: responsibilities=5, requirements=5, niceToHave=3; `job-5`: responsibilities=5, requirements=5, niceToHave=3; `job-6`: responsibilities=5, requirements=5, niceToHave=3; `job-7`: responsibilities=5, requirements=5, niceToHave=3; `job-8`: responsibilities=5, requirements=5, niceToHave=3.
- **json guard (PLAN.md §5.3):** never triggered — all 24 json values were arrays of strings; no field was skipped.
- `count(*[_type=="job" && _id in path("drafts.**")])` = 0.
- Previously migrated types re-checked and unchanged: `category` = 4, `author` = 4, `service` = 4.
- Re-confirmed out-of-band with a throwaway script using a **fresh** `@sanity/client` (no harness
  code, `useCdn: false`), which reproduced every number above independently: 8 documents,
  `defined(type)` = 0, `defined(employmentType)` = 8, 8/8 `postedDate` strings byte-identical to
  Strapi, 24/24 arrays in source order, 104/104 array items plain strings with no `_key`,
  0 `drafts.*` ids, all 8 slugs equal to their Strapi `uid`. The script was deleted afterwards.

---

## Phase 2 — `testimonial` (agent: content-migrator)

**Date:** 2026-07-22
**Source:** `GET /api/testimonials`
**Result: PASS**

| Metric | Value |
| --- | --- |
| Source count (Strapi) | **8** |
| Target count (Sanity `count(*[_type=="testimonial"])`) | **8** |
| Mismatches | 0 |
| Errors | 0 |

### `_id` mapping

| Strapi `id` | Strapi `documentId` | Sanity `_id` | authorName — company |
| --- | --- | --- | --- |
| 1 | `bnajju5uw68d99wxr5oifziu` | `testimonial-1` | `Rajesh Shrestha — Himalayan United Bank` |
| 2 | `uufsci0uxw10kokqc4ekb3b6` | `testimonial-2` | `Anisha Gurung — IronPeak Fitness` |
| 3 | `lzht1jri9rt3778vog9qf9gm` | `testimonial-3` | `Sarah Whitfield — Meridian Logistics` |
| 4 | `s8quc32asujy7jkgqmntcwkn` | `testimonial-4` | `Dr. Alan Reyes — Northgate Health` |
| 5 | `ze0mcgi0ihkt1rjb9m3l7ae6` | `testimonial-5` | `James Okafor — Atlas Retail Group` |
| 6 | `mgo9pzpku22tchpwg3cgfmp1` | `testimonial-6` | `Michelle Tran — FinEdge Capital` |
| 7 | `jzn9wtu7wa6w8ch6i9n1ai4s` | `testimonial-7` | `Robert Castellanos — Bluepeak Manufacturing` |
| 8 | `sldv17tq8cy5k1mlr5gb9zvv` | `testimonial-8` | `Patricia Nwosu — Veridian Energy` |

### Mismatches

None.

### Errors

None.

### Notes

- Written with `createOrReplace` in a single transaction — re-running converges rather than duplicating.
- All ids are published (no `drafts.*` prefix), per PLAN.md §8.2.
- `count(*[_type=="testimonial"])` = **8**.
- **`featured: false` is WRITTEN, not omitted (PLAN.md §5.6):** `count(*[_type=="testimonial" && defined(featured)])` = **8** — every document stores the field. Breakdown: `featured == true` = **4** (source: 4), `featured == false` = **4** (source: 4). GROQ filters on `featured == true` therefore see a real boolean on all 8 document(s).
- Per-document `featured` round-trip: `testimonial-1` `true` → `true`; `testimonial-2` `true` → `true`; `testimonial-3` `true` → `true`; `testimonial-4` `true` → `true`; `testimonial-5` `false` → `false`; `testimonial-6` `false` → `false`; `testimonial-7` `false` → `false`; `testimonial-8` `false` → `false`.
- **Scalars byte-exact:** 32 non-empty `quote`/`authorName`/`authorRole`/`company` value(s) compared **as strings** against a fresh Strapi read — all characters are ASCII (no curly apostrophes or em-dashes in the source), so nothing could be mangled by an encoding round-trip.
- **`order` is a number:** 8/8 value(s) compared, each `typeof === 'number'` in Sanity and equal to the Strapi integer — `testimonial-1`=1, `testimonial-2`=2, `testimonial-3`=3, `testimonial-4`=4, `testimonial-5`=5, `testimonial-6`=6, `testimonial-7`=7, `testimonial-8`=8.
- **`authorName`/`authorRole` stay denormalised strings (PLAN.md §6.4):** `count(*[_type=="testimonial" && defined(author)])` = **0** — no testimonial was "improved" into a reference to the `author` documents.
- **Field guards:** never triggered — every source row carried a real boolean `featured` and an integer `order`; nothing was coerced or defaulted.
- `count(*[_type=="testimonial" && _id in path("drafts.**")])` = 0.
- Previously migrated types re-checked and unchanged: `category` = 4, `author` = 4, `service` = 4, `job` = 8.
- Re-confirmed out-of-band with a throwaway script using a **fresh** `@sanity/client` (no harness
  code, `useCdn: false`), which reproduced every number above independently: 8 documents,
  `defined(featured)` = 8, `featured == true` = 4, `featured == false` = 4 (matching 4/4 in Strapi),
  32/32 scalar strings identical to Strapi at the code-point level, 8/8 `order` values `typeof
  'number'`, `defined(author)` = 0, 0 `drafts.*` ids, and every document carrying exactly the field
  set `quote, authorName, authorRole, company, featured, order`. The script was deleted afterwards.

---

## Phase 2 — `faqItem` (agent: content-migrator)

**Date:** 2026-07-22
**Source:** `GET /api/faq-items`
**Result: PASS**

| Metric | Value |
| --- | --- |
| Source count (Strapi) | **12** |
| Target count (Sanity `count(*[_type=="faqItem"])`) | **12** |
| Mismatches | 0 |
| Errors | 0 |

### `_id` mapping

| Strapi `id` | Strapi `documentId` | Sanity `_id` | question (truncated) |
| --- | --- | --- | --- |
| 1 | `bh253bahtmtuzwxqyg2nhkkv` | `faqItem-1` | `What services does Converge Solutions offer?` |
| 2 | `sjzpzn5ircmid4w1ppq5v6hc` | `faqItem-2` | `Where are you located, and who do you work with?` |
| 3 | `c8syx3n8d069sxn30a3gju43` | `faqItem-3` | `Do you work with international clients across time…` |
| 4 | `p6il9q5ceirrc09nfjzxgdf7` | `faqItem-4` | `What industries do you know best?` |
| 5 | `fi45bpxpmj3jxgusccwlbv09` | `faqItem-5` | `How big is a typical engagement?` |
| 6 | `mrqw83yc85tb96qr7p6qe9nz` | `faqItem-6` | `How do you price projects?` |
| 7 | `epripmusqd9ioxyftdykp8lu` | `faqItem-7` | `How do you communicate during projects?` |
| 8 | `wna4x5kxhhyta9lfxjhr7x9v` | `faqItem-8` | `Who owns the intellectual property?` |
| 9 | `u66kilee0x6421bjbxl9dzl2` | `faqItem-9` | `Can you integrate with hardware kiosks, turnstiles…` |
| 10 | `u3v45jg5tovnwjl2eef6wpyu` | `faqItem-10` | `What does ongoing support look like after launch?` |
| 11 | `rsld087fwcx5wdos7yx96420` | `faqItem-11` | `Can you work alongside our in-house team?` |
| 12 | `rwwxy6zxpe5a59wsntz4d5mc` | `faqItem-12` | `How do we get started?` |

### Mismatches

None.

### Errors

None.

### Notes

- Written with `createOrReplace` in a single transaction — re-running converges rather than duplicating.
- All ids are published (no `drafts.*` prefix), per PLAN.md §8.2.
- `count(*[_type=="faqItem"])` = **12**.
- **Pagination (12 rows, the first multi-page type):** the migrating read returned **12** item(s) and Strapi reported `meta.pagination.total` = **12** — equal, so nothing was left behind. Independently re-read with `pagination[pageSize]=5`, which forced **3** page(s) and returned **12** item(s) with an identical id set `[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]`. Page 1 alone would have yielded 5.
- **`category` stayed a PLAIN STRING, not a reference (PLAN.md §6.4):** `count(*[_type=="faqItem" && defined(category._ref)])` = **0**, and all 12 stored `category` value(s) are `typeof === 'string'`. The `category` DOCUMENT type (4 docs) is unrelated to this free-text label and was not linked to.
- **Distinct `category` labels** (4): `General` (5), `Pricing` (1), `Process` (4), `Services` (2) — identical to the distinct set in Strapi.
- **Scalars byte-exact:** 36 non-empty `question`/`answer`/`category` value(s) compared **as strings** against a fresh Strapi read — 3 non-ASCII character(s) present (U+2013) and all survived byte-identical.
- **`order` is a number:** 12/12 value(s) compared, each `typeof === 'number'` in Sanity and equal to the Strapi integer — `faqItem-1`=1, `faqItem-2`=2, `faqItem-3`=3, `faqItem-4`=4, `faqItem-5`=5, `faqItem-6`=6, `faqItem-7`=7, `faqItem-8`=8, `faqItem-9`=9, `faqItem-10`=10, `faqItem-11`=11, `faqItem-12`=12. `count(*[_type=="faqItem" && defined(order)])` = 12.
- **Field guards:** never triggered — every source row carried string `question`/`answer`/`category` values and an integer `order`; nothing was coerced.
- `count(*[_type=="faqItem" && _id in path("drafts.**")])` = 0.
- Source endpoint is `/api/faq-items` (kebab-case plural); the Sanity `_type` is `faqItem` (camelCase) — different spellings, deliberately.
- Previously migrated types re-checked and unchanged: `category` = 4, `author` = 4, `service` = 4, `job` = 8, `testimonial` = 8.
- Re-confirmed out-of-band with a throwaway script using a **fresh** `@sanity/client` (no harness
  code, `useCdn: false`), which reproduced every number above independently: Strapi
  `pagination[pageSize]=100` → 12 items with `total: 12`; `pagination[pageSize]=5` → `pageCount: 3`,
  5 items on page 1, 12 items over 3 pages, identical id set `[1…12]`; Sanity `count` = 12,
  `defined(category._ref)` = 0, `typeof category` = `'string'` on all 12, 36/36 scalar strings
  identical to Strapi at the code-point level (including the 3 U+2013 en-dashes), 12/12 `order`
  values `typeof 'number'` and equal, 0 `drafts.*` ids, every document carrying exactly the field
  set `question, answer, category, order`, and label counts General 5 / Process 4 / Services 2 /
  Pricing 1. The script was deleted afterwards.

---

## Phase 2 — `project` (agent: content-migrator)

**Date:** 2026-07-23
**Source:** `GET /api/projects`
**Result: PASS**

| Metric | Value |
| --- | --- |
| Source count (Strapi) | **8** |
| Target count (Sanity `count(*[_type=="project"])`) | **8** |
| Mismatches | 0 |
| Errors | 0 |

### `_id` mapping

| Strapi `id` | Strapi `documentId` | Sanity `_id` | slug |
| --- | --- | --- | --- |
| 1 | `ki19lgb7vw5jxpsx96jppxd8` | `project-1` | `kiosk-banking-platform` |
| 2 | `v3p4aky8x449v0iqg6lhkru9` | `project-2` | `gym-automation-system` |
| 3 | `p7yswnrep9l03mb8q23r3ivl` | `project-3` | `meridian-fleet-platform` |
| 4 | `envmrnatdo1dioej9hepxh2g` | `project-4` | `northgate-patient-portal` |
| 5 | `z1bysy38wkigqqx1z1ku1uje` | `project-5` | `atlas-cloud-migration` |
| 6 | `zaegdskmxo430eeukons0kdf` | `project-6` | `finedge-technology-strategy` |
| 7 | `ji3p4t54uihx4a57x6ug7869` | `project-7` | `bluepeak-iot-analytics` |
| 8 | `wikhljl5zex4o3fey0rh8p8v` | `project-8` | `veridian-erp-modernization` |

### Mismatches

None.

### Errors

None.

### Notes

- Written with `createOrReplace` in a single transaction — re-running converges rather than duplicating.
- All ids are published (no `drafts.*` prefix), per PLAN.md §8.2.
- `count(*[_type=="project"])` = **8**.
- **`service` references all resolve (PLAN.md §6.2/§6.3):** `count(*[_type=="project" && defined(service)])` = **8** (source: 8); 0 dangling, 0 pointing at a non-`service` document. Resolution table: `project-1` → `service-1` ✓ (custom-software-development); `project-2` → `service-4` ✓ (digital-transformation); `project-3` → `service-1` ✓ (custom-software-development); `project-4` → `service-4` ✓ (digital-transformation); `project-5` → `service-3` ✓ (cloud-solutions); `project-6` → `service-2` ✓ (it-consulting); `project-7` → `service-1` ✓ (custom-software-development); `project-8` → `service-4` ✓ (digital-transformation).
- Per-document `service` round-trip vs Strapi relation id: `project-1` → `service-1`; `project-2` → `service-4`; `project-3` → `service-1`; `project-4` → `service-4`; `project-5` → `service-3`; `project-6` → `service-2`; `project-7` → `service-1`; `project-8` → `service-4`.
- **`featured: false` is WRITTEN, not omitted (PLAN.md §5.6):** `count(*[_type=="project" && defined(featured)])` = **8**. Breakdown: `featured == true` = **3** (source: 3), `featured == false` = **5** (source: 5).
- **`seo` unset on all documents — faithful:** `count(*[_type=="project" && defined(seo)])` = **0**; every source row has `seo: null`, so the key is omitted rather than written as `null` or `{}`.
- **Scalars byte-exact:** 88 non-empty value(s) across `title`/`client`/`industry`/`year`/`summary`/`challenge`/`approach`/`solution`/`testimonialQuote`/`testimonialAuthor`/`testimonialRole` compared **as strings** against a fresh Strapi read — all characters are ASCII. `year` stays a **string** (e.g. "2025"), never parsed to a number.
- **`testimonialQuote`/`testimonialAuthor`/`testimonialRole` stay denormalised strings (PLAN.md §6.4)** — not converted into references to the `testimonial` documents.
- **`results` `_key` + order:** 24 `stat` item(s) checked, 0 retaining Strapi's `id`; 8/8 arrays matched source order element-for-element (Strapi component `id` → Sanity `_key`, plus value/label).
- **`tags` are primitives (PLAN.md §5.3):** 38 item(s) checked, 0 non-string; 8/8 arrays matched source order element-for-element.
- Per-document array counts: `project-1`: results=3, tags=5; `project-2`: results=3, tags=5; `project-3`: results=3, tags=5; `project-4`: results=3, tags=5; `project-5`: results=3, tags=5; `project-6`: results=3, tags=4; `project-7`: results=3, tags=5; `project-8`: results=3, tags=4.
- **Field guards:** never triggered — every source row carried a real boolean `featured` and a `tags` array of strings; nothing was coerced or skipped.
- `count(*[_type=="project" && _id in path("drafts.**")])` = 0.
- Previously migrated types re-checked and unchanged: `category` = 4, `author` = 4, `service` = 4, `job` = 8, `testimonial` = 8, `faqItem` = 12.

---

## Phase 2 — `article` (agent: content-migrator)

**Date:** 2026-07-23
**Source:** `GET /api/articles`
**Result: PASS**

| Metric | Value |
| --- | --- |
| Source count (Strapi) | **7** |
| Target count (Sanity `count(*[_type=="article"])`) | **7** |
| Mismatches | 0 |
| Errors | 0 |

### `_id` mapping

| Strapi `id` | Strapi `documentId` | Sanity `_id` | slug |
| --- | --- | --- | --- |
| 1 | `rjweystc40g23xeg37cbqlwl` | `article-1` | `why-cloud-bills-grow` |
| 2 | `xd2al4w1c46tiqn5nb58gd28` | `article-2` | `strangler-fig-legacy-modernization` |
| 3 | `rc6ks9q5fhiszfzag6a48fk0` | `article-3` | `offline-first-software-nepal` |
| 4 | `pnevji6cngxwxnnhlf5omb4k` | `article-4` | `choosing-software-development-partner` |
| 5 | `nbfsjse8v8bqcs9ptai4col5` | `article-5` | `zero-trust-pragmatic-guide` |
| 6 | `cvofb57rtduoy8lhq6vq9vxk` | `article-6` | `weekly-demos-software-delivery` |
| 7 | `qd12y7zjf17wdk5dx46sjuuk` | `article-7` | `converge-twelve-years` |

### Mismatches

None.

### Errors

None.

### Notes

- Written with `createOrReplace` in a single transaction — re-running converges rather than duplicating.
- All ids are published (no `drafts.*` prefix), per PLAN.md §8.2.
- `count(*[_type=="article"])` = **7**.
- **`category` references all resolve (PLAN.md §6.2/§6.3):** `count(*[_type=="article" && defined(category)])` = **7** (source: 7); 0 dangling, 0 non-`category`. Round-trip vs Strapi relation id: `article-1` → `category-1`; `article-2` → `category-2`; `article-3` → `category-2`; `article-4` → `category-3`; `article-5` → `category-1`; `article-6` → `category-2`; `article-7` → `category-4`.
- **`author` references all resolve (PLAN.md §6.2/§6.3):** `count(*[_type=="article" && defined(author)])` = **7** (source: 7); 0 dangling, 0 non-`author`. Round-trip vs Strapi relation id: `article-1` → `author-3`; `article-2` → `author-1`; `article-3` → `author-1`; `article-4` → `author-2`; `article-5` → `author-1`; `article-6` → `author-1`; `article-7` → `author-2`.
- **`featured: false` is WRITTEN, not omitted (PLAN.md §5.6):** `count(*[_type=="article" && defined(featured)])` = **7**. Breakdown: `featured == true` = **2** (source: 2), `featured == false` = **5** (source: 5).
- **`seo` unset on all documents — faithful:** `count(*[_type=="article" && defined(seo)])` = **0**; every source row has `seo: null`, so the key is omitted rather than written as `null`/`{}`.
- **Markdown → Portable Text (PLAN.md §5.1):** 7/7 article(s) carry non-empty `content`; 109 block(s) total, 0 without a `_key`. Marks/styles surviving: 33 heading block(s) (h2–h4), 20 list item(s) (bullet+number), 26 strong span(s), 4 emphasis span(s). Per-article: `article-1`: blocks=18, headings=4, listItems=4, strong=9, em=0; `article-2`: blocks=16, headings=4, listItems=4, strong=7, em=1; `article-3`: blocks=15, headings=6, listItems=0, strong=0, em=0; `article-4`: blocks=20, headings=5, listItems=8, strong=5, em=1; `article-5`: blocks=14, headings=6, listItems=0, strong=0, em=0; `article-6`: blocks=15, headings=4, listItems=4, strong=4, em=2; `article-7`: blocks=11, headings=4, listItems=0, strong=1, em=0.
- **Content preservation:** worst plain-text delta (source Markdown stripped vs flattened Portable Text) = **0.00%** (threshold 15%). Per-article: `article-1`: src=2351 pt=2351 Δ=0.00%; `article-2`: src=2372 pt=2372 Δ=0.00%; `article-3`: src=2708 pt=2708 Δ=0.00%; `article-4`: src=2322 pt=2322 Δ=0.00%; `article-5`: src=2019 pt=2019 Δ=0.00%; `article-6`: src=2010 pt=2010 Δ=0.00%; `article-7`: src=1908 pt=1908 Δ=0.00%.
- **Note — source has `*italic*` emphasis** (articles 2, 4, 6), beyond the "headings/bold/lists" audit summary; `em` is an allowed `blockContent` decorator, so it is preserved rather than dropped.
- **Field guards:** never triggered — every source row carried a real boolean `featured`; nothing was coerced.
- `count(*[_type=="article" && _id in path("drafts.**")])` = 0.
- Previously migrated types re-checked and unchanged: `category` = 4, `author` = 4, `service` = 4, `project` = 8, `job` = 8, `testimonial` = 8, `faqItem` = 12.

---

## Phase 2 — `global` (agent: content-migrator)

**Date:** 2026-07-23
**Source:** `GET /api/global`
**Result: PASS**

| Metric | Value |
| --- | --- |
| Source count (Strapi) | **1** |
| Target count (Sanity `count(*[_type=="global"])`) | **1** |
| Mismatches | 0 |
| Errors | 0 |

### `_id` mapping

| Strapi `id` | Strapi `documentId` | Sanity `_id` | siteName |
| --- | --- | --- | --- |
| 1 | `yygwrymz3ns7pzg3143ojca7` | `global` | `Converge Solutions` |

### Mismatches

None.

### Errors

None.

### Notes

- Written with `createOrReplace` in a single transaction — re-running converges rather than duplicating.
- All ids are published (no `drafts.*` prefix), per PLAN.md §8.2.
- `count(*[_type=="global"])` = **1**, all with the bare fixed `_id == "global"`.
- **Singleton `_id` (PLAN.md §2.2 line 250 / §3):** the document uses the bare string `"global"`, NOT `global-1` — nothing references a singleton, so the `${type}-${numericId}` convention does not apply. `count(*[_type=="global" && _id=="global"])` = **1**; no `global-<numericId>` document exists.
- **No components, references, or media.** All ten fields are flat scalars — 0 component arrays (PLAN.md §5.4 `_key` handling N/A), 0 references to resolve, and 0 image/media fields (the source `global` schema has none), so no Strapi URL is inlined and nothing is skipped.
- **Scalars byte-exact:** 10 non-empty value(s) (siteName, tagline, email, phone, address, linkedinUrl, twitterUrl, githubUrl, mapEmbedUrl, footerText) compared **as strings** against a fresh `fetchSingle('/api/global')` read — all characters are ASCII, so nothing could be mangled by an encoding round-trip.
- `count(*[_type=="global" && _id in path("drafts.**")])` = 0.
- Source endpoint is the SINGULAR `/api/global` (a Strapi single type), fetched with `fetchSingle` — its `data` is one object, not an array.
- Previously migrated types re-checked and unchanged: `category` = 4, `author` = 4, `service` = 4, `job` = 8, `testimonial` = 8, `faqItem` = 12.

---

## Phase 2 — `homepage` (agent: content-migrator)

**Date:** 2026-07-23
**Source:** `GET /api/homepage`
**Result: PASS**

| Metric | Value |
| --- | --- |
| Source count (Strapi) | **1** |
| Target count (Sanity `count(*[_type=="homepage"])`) | **1** |
| Mismatches | 0 |
| Errors | 0 |

### `_id` mapping

| Strapi `id` | Strapi `documentId` | Sanity `_id` | heroTitle |
| --- | --- | --- | --- |
| 1 | `izcejh9osltyo70i4y9a1nr1` | `homepage` | `Where great ideas and great engineering converge` |

### Mismatches

None.

### Errors

None.

### Notes

- Written with `createOrReplace` in a single transaction — re-running converges rather than duplicating.
- All ids are published (no `drafts.*` prefix), per PLAN.md §8.2.
- `count(*[_type=="homepage"])` = **1**, all with the bare fixed `_id == "homepage"`.
- **Singleton `_id` (PLAN.md §2.2 line 250 / §3):** the document uses the bare string `"homepage"`, NOT `homepage-1` — nothing references a singleton. `count(*[_type=="homepage" && _id=="homepage"])` = **1**; no `homepage-<numericId>` document exists.
- **Every component-array item is keyed (PLAN.md §5.4 — the load-bearing invariant):** `count(*[_type=="homepage"][0].stats[!defined(_key)])` = 0; `count(*[_type=="homepage"][0].processSteps[!defined(_key)])` = 0; `count(*[_type=="homepage"][0].industries[!defined(_key)])` = 0; `count(*[_type=="homepage"][0].whyUs[!defined(_key)])` = 0. Each item's `_key` is `String(Strapi component id)`, order preserved, Strapi's inner `id` dropped.
- **Component array item counts:** `stats` = 4, `processSteps` = 4, `industries` = 6, `whyUs` = 6.
- **`seo` unset — faithful:** source `seo` is `null`, so the key is omitted rather than written as `null` or `{}` (PLAN.md §3). `defined(seo)` on the stored doc = false.
- **Scalars byte-exact:** 8 non-empty value(s) across heroEyebrow/heroTitle/heroSubtitle/missionTitle/missionText/processTitle/industriesTitle/whyUsTitle compared **as strings** against a fresh `fetchSingle('/api/homepage')` read — 3 non-ASCII character(s) present (U+00B7) and all survived byte-identical.
- **No references, no media:** `homepage` has 0 relations and — the source schema and every component has NO media field — 0 image/media fields, so nothing is skipped and no Strapi URL is inlined.
- `count(*[_type=="homepage" && _id in path("drafts.**")])` = 0.
- Source endpoint is the SINGULAR `/api/homepage` (a Strapi single type), fetched with `fetchSingle` — its `data` is one object, not an array.
- Previously migrated types re-checked and unchanged: `category` = 4, `author` = 4, `article` = 7, `service` = 4, `project` = 8, `job` = 8, `testimonial` = 8, `faqItem` = 12, `global` = 1.

---

## Phase 2 — `aboutPage` (agent: content-migrator)

**Date:** 2026-07-23
**Source:** `GET /api/about-page`
**Result: PASS**

| Metric | Value |
| --- | --- |
| Source count (Strapi) | **1** |
| Target count (Sanity `count(*[_type=="aboutPage"])`) | **1** |
| Mismatches | 0 |
| Errors | 0 |

### `_id` mapping

| Strapi `id` | Strapi `documentId` | Sanity `_id` | heroTitle |
| --- | --- | --- | --- |
| 1 | `z18d0ftpftp4q6uwsrzp53b1` | `aboutPage` | `World-class software, built in Kathmandu` |

### Mismatches

None.

### Errors

None.

### Notes

- Written with `createOrReplace` in a single transaction — re-running converges rather than duplicating.
- All ids are published (no `drafts.*` prefix), per PLAN.md §8.2.
- `count(*[_type=="aboutPage"])` = **1**, all with the bare fixed `_id == "aboutPage"`.
- **Singleton `_id` (PLAN.md §2.2 line 250 / §3):** the document uses the bare string `"aboutPage"`, NOT `aboutPage-1` — nothing references a singleton. `count(*[_type=="aboutPage" && _id=="aboutPage"])` = **1**; no `aboutPage-<numericId>` document exists. Source endpoint is the KEBAB-CASE `/api/about-page` (a Strapi single type), fetched with `fetchSingle` — its `data` is one object, not an array.
- **Every component-array item is keyed (PLAN.md §5.4 — the load-bearing invariant):** `count(*[_id=="aboutPage"][0].milestones[!defined(_key)])` = 0; `count(*[_id=="aboutPage"][0].values[!defined(_key)])` = 0; `count(*[_id=="aboutPage"][0].team[!defined(_key)])` = 0; `count(*[_id=="aboutPage"][0].stats[!defined(_key)])` = 0. Each item's `_key` is `String(Strapi component id)`, order preserved, Strapi's inner `id` dropped.
- **Component array item counts:** `milestones` = 8, `values` = 6, `team` = 4, `stats` = 4.
- **`userImage` UNSET on every team member (PLAN.md §7 / ground rule #4 — CRITICAL):** `count(*[_id=="aboutPage"][0].team)` = **4** member(s), `count(*[_id=="aboutPage"][0].team[defined(userImage)])` = **0**. The Strapi `shared.team-member` component has no image field, so nothing was mapped; `userImage` is a Sanity-only field left for editors to populate (0 stored member(s) carry the key).
- **No image OPEN QUESTION:** the Strapi team-member component exposes only name/role/bio/funFact — no avatar/photo/image field resolved, so there was nothing that could have been mapped into `userImage`.
- **`seo` unset — faithful:** source `seo` is `null`, so the key is omitted rather than written as `null` or `{}` (PLAN.md §3). `defined(seo)` on the stored doc = false.
- **Scalars byte-exact:** 8 non-empty value(s) across heroTitle/heroText/storyTitle/storyText/globalTitle/globalText/milestonesTitle/valuesTitle compared **as strings** against a fresh `fetchSingle('/api/about-page')` read — all characters are ASCII.
- **No references, no media:** `aboutPage` has 0 relations and 0 image/media fields in the source, so nothing is skipped and no Strapi URL is inlined.
- `count(*[_type=="aboutPage" && _id in path("drafts.**")])` = 0.
- Previously migrated types re-checked and unchanged: `category` = 4, `author` = 4, `article` = 7, `service` = 4, `project` = 8, `job` = 8, `testimonial` = 8, `faqItem` = 12, `global` = 1, `homepage` = 1.

---

## Phase 2 — `careersPage` (agent: content-migrator)

**Date:** 2026-07-23
**Source:** `GET /api/careers-page`
**Result: PASS**

| Metric | Value |
| --- | --- |
| Source count (Strapi) | **1** |
| Target count (Sanity `count(*[_type=="careersPage"])`) | **1** |
| Mismatches | 0 |
| Errors | 0 |

### `_id` mapping

| Strapi `id` | Strapi `documentId` | Sanity `_id` | heroTitle |
| --- | --- | --- | --- |
| 1 | `lcb599jly6cdqfo07wq5iikf` | `careersPage` | `Do the best work of your career, from Kathmandu` |

### Mismatches

None.

### Errors

None.

### Notes

- Written with `createOrReplace` in a single transaction — re-running converges rather than duplicating.
- All ids are published (no `drafts.*` prefix), per PLAN.md §8.2.
- `count(*[_type=="careersPage"])` = **1**, all with the bare fixed `_id == "careersPage"`.
- **Singleton `_id` (PLAN.md §2.2 line 250):** the document uses the bare string `"careersPage"`, NOT `careersPage-1`. `count(*[_type=="careersPage" && _id=="careersPage"])` = **1**. Source endpoint is the KEBAB-CASE `/api/careers-page`, fetched with `fetchSingle`.
- **Every component-array item is keyed (PLAN.md §5.4):** `cultureValues`[!_key] = 0; `benefits`[!_key] = 0; `hiringSteps`[!_key] = 0. Each `_key` is `String(Strapi component id)`, order preserved, inner `id` dropped.
- **Component array item counts:** `cultureValues` = 6, `benefits` = 6, `hiringSteps` = 4.
- **`seo` unset — faithful:** source `seo` is `null`, so the key is omitted (PLAN.md §3). `defined(seo)` = false.
- **Scalars byte-exact:** 5 non-empty value(s) compared as strings against a fresh `fetchSingle('/api/careers-page')` read — all characters are ASCII.
- **No references, no media:** `careersPage` has 0 relations and 0 image/media fields, so nothing is skipped and no Strapi URL is inlined.
- `count(*[_type=="careersPage" && _id in path("drafts.**")])` = 0.
- Previously migrated types re-checked and unchanged: `category` = 4, `author` = 4, `article` = 7, `service` = 4, `project` = 8, `job` = 8, `testimonial` = 8, `faqItem` = 12, `global` = 1, `homepage` = 1, `aboutPage` = 1.

---

## Phase 2 — `privacyPolicy` (agent: content-migrator)

**Date:** 2026-07-23
**Source:** `GET /api/privacy-policy`
**Result: PASS**

| Metric | Value |
| --- | --- |
| Source count (Strapi) | **1** |
| Target count (Sanity `count(*[_type=="privacyPolicy"])`) | **1** |
| Mismatches | 0 |
| Errors | 0 |

### `_id` mapping

| Strapi `id` | Strapi `documentId` | Sanity `_id` | title |
| --- | --- | --- | --- |
| 1 | `p6ey2w1vbosvub4y0yt7yvzl` | `privacyPolicy` | `Privacy Policy` |

### Mismatches

None.

### Errors

None.

### Notes

- Written with `createOrReplace` in a single transaction — re-running converges rather than duplicating.
- All ids are published (no `drafts.*` prefix), per PLAN.md §8.2.
- `count(*[_type=="privacyPolicy"])` = **1**, all with the bare fixed `_id == "privacyPolicy"`. Source endpoint is the KEBAB-CASE `/api/privacy-policy` (a Strapi single type), fetched with `fetchSingle`.
- **Markdown → Portable Text (PLAN.md §5.1):** `content` converted to **17** block(s), every block keyed (`content[!defined(_key)]` = 0). Plain-text preservation delta = **0.04%** (threshold 15%) vs the source Markdown stripped to plain text.
- **`title` + `updatedDate` byte-exact:** compared as strings against a fresh `fetchSingle('/api/privacy-policy')` read; `updatedDate` copied VERBATIM (PLAN.md §5.5), no reformatting.
- **No references, no media, no components:** only `title`, a date string, and one richtext field. The converter refuses to drop an inline image or unrepresentable node, so no Strapi URL can leak in.
- `count(*[_type=="privacyPolicy" && _id in path("drafts.**")])` = 0.
- Previously migrated types re-checked and unchanged: `category` = 4, `author` = 4, `article` = 7, `service` = 4, `project` = 8, `job` = 8, `testimonial` = 8, `faqItem` = 12, `global` = 1, `homepage` = 1, `aboutPage` = 1, `careersPage` = 1.

---

## Phase 2 — `termsOfService` (agent: content-migrator)

**Date:** 2026-07-23
**Source:** `GET /api/terms-of-service`
**Result: PASS**

| Metric | Value |
| --- | --- |
| Source count (Strapi) | **1** |
| Target count (Sanity `count(*[_type=="termsOfService"])`) | **1** |
| Mismatches | 0 |
| Errors | 0 |

### `_id` mapping

| Strapi `id` | Strapi `documentId` | Sanity `_id` | title |
| --- | --- | --- | --- |
| 1 | `e25d0dfmonfioyw6meyg9gxi` | `termsOfService` | `Terms of Service` |

### Mismatches

None.

### Errors

None.

### Notes

- Written with `createOrReplace` in a single transaction — re-running converges rather than duplicating.
- All ids are published (no `drafts.*` prefix), per PLAN.md §8.2.
- `count(*[_type=="termsOfService"])` = **1**, all with the bare fixed `_id == "termsOfService"`. Source endpoint is the KEBAB-CASE `/api/terms-of-service` (a Strapi single type), fetched with `fetchSingle`.
- **Markdown → Portable Text (PLAN.md §5.1):** `content` converted to **18** block(s), every block keyed (`content[!defined(_key)]` = 0). Plain-text preservation delta = **0.05%** (threshold 15%) vs the source Markdown stripped to plain text.
- **`title` + `updatedDate` byte-exact:** compared as strings against a fresh `fetchSingle('/api/terms-of-service')` read; `updatedDate` copied VERBATIM (PLAN.md §5.5), no reformatting.
- **No references, no media, no components:** only `title`, a date string, and one richtext field. The converter refuses to drop an inline image or unrepresentable node, so no Strapi URL can leak in.
- `count(*[_type=="termsOfService" && _id in path("drafts.**")])` = 0.
- Previously migrated types re-checked and unchanged: `category` = 4, `author` = 4, `article` = 7, `service` = 4, `project` = 8, `job` = 8, `testimonial` = 8, `faqItem` = 12, `global` = 1, `homepage` = 1, `aboutPage` = 1, `careersPage` = 1, `privacyPolicy` = 1.

---

## Phase 6 — Final verification report (2026-07-23)

Full source→target verification, run in the main session (read-only) rather than via the
`verifier` subagent because the monthly spend limit terminated subagent execution mid-run. Every
per-type `verify` hook had already returned **PASS** at migration time; this is the consolidated
cross-type pass.

### Document counts — source (Strapi) vs target (Sanity)

| Type | Kind | Source | Target | Result |
| --- | --- | --- | --- | --- |
| category | collection | 4 | 4 | ✅ |
| author | collection | 4 | 4 | ✅ |
| article | collection | 7 | 7 | ✅ |
| service | collection | 4 | 4 | ✅ |
| project | collection | 8 | 8 | ✅ |
| job | collection | 8 | 8 | ✅ |
| testimonial | collection | 8 | 8 | ✅ |
| faqItem | collection | 12 | 12 | ✅ |
| global | singleton | 1 | 1 | ✅ |
| homepage | singleton | 1 | 1 | ✅ |
| aboutPage | singleton | 1 | 1 | ✅ |
| careersPage | singleton | 1 | 1 | ✅ |
| privacyPolicy | singleton | 1 | 1 | ✅ |
| termsOfService | singleton | 1 | 1 | ✅ |
| **TOTAL** | | **61** | **61** | ✅ |

### Reference integrity

- `project.service` → `service`: **0** dangling / wrong-type, **0** projects missing a service ref (all 8 resolve).
- `article.category` → `category`: **0** dangling / wrong-type (all 7 resolve).
- `article.author` → `author`: **0** dangling / wrong-type (all 7 resolve).

### Draft / publish state

- `count(*[_id in path("drafts.**")])` = **0** across the entire dataset — everything is published (PLAN.md §8.2).

### `userImage` (PLAN.md §7 / ground rule #4)

- Field **defined in schema** on `author` (`documents/author.ts`) and `teamMember` (`objects/teamMember.ts`):
  `type: 'image'`, `options.hotspot: true`, `alt` **required**, `caption` optional.
- Field **left unset on every migrated doc**: `count(*[_type=="author" && defined(userImage)])` = **0**;
  `count(*[_id=="aboutPage"][0].team[defined(userImage)])` = **0**. Editors populate these later.

### Assets

- The entire Strapi media library is a single applicant CV (PDF) — a file, not an image, behind a 403,
  and PII per Q1. No image assets exist to upload, and no content field references media. No inline
  Strapi URLs were written anywhere (the Markdown→Portable Text converter throws rather than embedding
  an image URL). **0 assets uploaded — correct and expected.**

### Portable Text (PLAN.md §5.1)

- `article.content` (7 docs), `privacyPolicy.content`, `termsOfService.content` converted Markdown→Portable
  Text against the compiled `blockContent` schema. Every block keyed; plain-text preservation delta 0–<15%
  on all docs. Headings, bold, italic, and both list types preserved.

### OVERALL: ✅ PASS

All 61 documents migrated, all references resolve, no drafts, `userImage` schema-present and value-unset,
no Strapi URLs inlined. Migration complete.
