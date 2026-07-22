# Strapi → Sanity Migration Plan

**Source:** `cms/` — Strapi 5.50.2, PostgreSQL, port 1337
**Target:** `sanity-studio/` — Sanity Studio v3 (NOT YET SCAFFOLDED — see §0)
**Status:** PLANNING. No content has been migrated. No Sanity project exists yet.

---

## 0. Preconditions (must happen before any migration)

1. **Scaffold the Studio.** Not done — `./sanity-studio` does not exist. Run interactively:
   ```bash
   npm create sanity@latest -- --template clean --create-project "Converge Solutions" --dataset production --output-path ./sanity-studio
   ```
   This requires a browser login and **creates a project on sanity.io**, so it must be run by a human, not an agent.
2. Record `projectId` and `dataset` into `sanity-studio/sanity.config.ts` and a root `.env.migration`
   (`SANITY_PROJECT_ID`, `SANITY_DATASET`, `SANITY_WRITE_TOKEN`, `STRAPI_URL`, `STRAPI_API_TOKEN`).
3. `.env.migration` must be gitignored. The Sanity write token is a full-write credential.
4. Strapi must be running and reachable for export (`pnpm run develop` in `cms/`), with Postgres up.

---

## 1. Source inventory

17 content types (6 single, 11 collection) + 7 shared components. Field-by-field.

### Global characteristics (verified across all 17 schemas)

| Concern | Finding |
| --- | --- |
| **i18n / locales** | **NOT PRESENT.** `@strapi/plugin-i18n` is not in `cms/package.json`; no schema carries `pluginOptions.i18n.localized`. Single-locale project. |
| **Draft & Publish** | **DISABLED EVERYWHERE.** All 17 schemas set `"options": { "draftAndPublish": false }`. Every document is live. |
| **Dynamic zones** | **NONE.** No `type: "dynamiczone"` anywhere. |
| **Rich text** | 3 fields only: `article.content`, `privacy-policy.content`, `terms-of-service.content` (Strapi 5 `richtext` = Markdown string). |
| **Media** | 2 fields only: `job-application.cv`, `job-application.coverLetter` — both `allowedTypes: ["files"]`, i.e. documents (CVs), **not images**. There is not a single image field in the CMS. |
| **Relations** | 2 logical edges: `article → category`, `article → author`, `project ↔ service`. Nothing else. |

### 1.1 Single types

#### `global` (`globals`) — site-wide settings
| Field | Strapi type | Notes |
| --- | --- | --- |
| siteName, tagline, email, phone, address | string | `email` is `string`, not `email` type |
| linkedinUrl, twitterUrl, githubUrl | string | plain strings, unvalidated |
| mapEmbedUrl | text | Google Maps iframe src |
| footerText | text | |

#### `homepage` (`homepages`)
| Field | Strapi type | Notes |
| --- | --- | --- |
| heroEyebrow, heroTitle | string | |
| heroSubtitle | text | |
| missionTitle | string | |
| missionText | text | |
| stats | component `shared.stat` (repeatable) | |
| processTitle | string | |
| processSteps | component `shared.process-step` (repeatable) | |
| industriesTitle | string | |
| industries | component `shared.feature` (repeatable) | |
| whyUsTitle | string | |
| whyUs | component `shared.feature` (repeatable) | |
| seo | component `shared.seo` (single) | |

#### `about-page` (`about_pages`)
| Field | Strapi type | Notes |
| --- | --- | --- |
| heroTitle, storyTitle, globalTitle, milestonesTitle, valuesTitle | string | |
| heroText, storyText, globalText | text | |
| milestones | component `shared.milestone` (repeatable) | |
| values | component `shared.feature` (repeatable) | |
| **team** | component `shared.team-member` (repeatable) | **← the "people" surface. See §7.** |
| stats | component `shared.stat` (repeatable) | |
| seo | component `shared.seo` (single) | |

#### `careers-page` (`careers_pages`)
| Field | Strapi type | Notes |
| --- | --- | --- |
| heroTitle, cultureTitle, benefitsTitle, hiringTitle | string | |
| heroText | text | |
| cultureValues | component `shared.feature` (repeatable) | |
| benefits | component `shared.feature` (repeatable) | |
| hiringSteps | component `shared.process-step` (repeatable) | |
| seo | component `shared.seo` (single) | |

#### `privacy-policy` (`privacy_policies`) / `terms-of-service` (`terms_of_services`)
Identical shape:
| Field | Strapi type | Notes |
| --- | --- | --- |
| title | string | |
| updatedDate | date | `YYYY-MM-DD`, no time, no zone |
| content | **richtext** | Markdown |

### 1.2 Collection types

#### `article` (`articles`)
| Field | Strapi type | Notes |
| --- | --- | --- |
| title | string, **required** | |
| slug | uid (targetField `title`), **required** | |
| excerpt | text | |
| content | **richtext** | Markdown |
| publishedDate | date | date-only |
| readingTime | integer | minutes, precomputed |
| featured | boolean, default false | |
| **category** | **relation** manyToOne → `api::category.category` | unidirectional |
| **author** | **relation** manyToOne → `api::author.author` | unidirectional |
| seo | component `shared.seo` | |

#### `author` (`authors`)
| Field | Strapi type | Notes |
| --- | --- | --- |
| name | string, **required** | |
| role | string | |
| bio | text | |
| — | — | **no image field exists. `userImage` is NEW. See §7.** |

#### `category` (`categories`)
| Field | Strapi type | Notes |
| --- | --- | --- |
| name | string, **required** | |
| slug | uid (targetField `name`), **required** | |

#### `service` (`services`)
| Field | Strapi type | Notes |
| --- | --- | --- |
| name | string, **required** | |
| slug | uid (targetField `name`), **required** | |
| icon | string | lucide-react icon name, resolved dynamically by `components/icon.tsx` |
| order | integer | manual sort key |
| tagline | string | |
| excerpt, overview | text | |
| offerings | **json** | `string[]` (confirmed `frontend/src/lib/types.ts:52`) |
| benefits | component `shared.feature` (repeatable) | |
| processSteps | component `shared.process-step` (repeatable) | |
| caseStudyTitle | string | |
| caseStudySummary | text | |
| caseStudyResults | component `shared.stat` (repeatable) | |
| faqs | component `shared.faq` (repeatable) | distinct from the `faq-item` collection type |
| **projects** | **relation** oneToMany → `api::project.project`, `mappedBy: service` | reverse side — **not stored**, derived from `project.service` |
| seo | component `shared.seo` | |

#### `project` (`projects`)
| Field | Strapi type | Notes |
| --- | --- | --- |
| title | string, **required** | |
| slug | uid (targetField `title`), **required** | |
| client, industry, year | string | `year` is a string, not a number |
| featured | boolean, default false | |
| summary, challenge, approach, solution | text | 4 separate plain-text narrative blocks |
| results | component `shared.stat` (repeatable) | |
| tags | **json** | `string[]` (`types.ts:74`) |
| **service** | **relation** manyToOne → `api::service.service`, `inversedBy: projects` | **owning side** |
| testimonialQuote | text | denormalised inline testimonial |
| testimonialAuthor, testimonialRole | string | not a relation to `testimonial` |
| seo | component `shared.seo` | |

#### `job` (`jobs`)
| Field | Strapi type | Notes |
| --- | --- | --- |
| title | string, **required** | |
| slug | uid (targetField `title`), **required** | |
| department, location, type | string | `type` = "Full-time" etc. **Renamed on target — `type` collides with Sanity's reserved `_type` semantics in some tooling.** |
| postedDate | date | |
| summary, description | text | |
| responsibilities, requirements, niceToHave | **json** | `string[]` (`types.ts:130-132`) |

#### `testimonial` (`testimonials`)
| Field | Strapi type | Notes |
| --- | --- | --- |
| quote | text, **required** | |
| authorName, authorRole, company | string | strings, not a relation to `author` |
| featured | boolean, default false | |
| order | integer | |

#### `faq-item` (`faq_items`)
| Field | Strapi type | Notes |
| --- | --- | --- |
| question | string, **required** | |
| answer | text | |
| category | string | free-text grouping label, **not** a relation to `category` |
| order | integer | |

#### ⚠ `contact-submission` (`contact_submissions`) — FORM INBOX
| Field | Strapi type | Notes |
| --- | --- | --- |
| firstName | string, required, max 100 | **PII** |
| lastName | string, max 100 | **PII** |
| email | email, required, max 254 | **PII** |
| phone | string, max 40 | **PII** |
| company | string, max 200 | |
| message | text, required, max 5000 | **PII** |
| source | string, max 100 | |
| status | enumeration `new\|read\|replied\|archived`, default `new`, required | |

#### ⚠ `job-application` (`job_applications`) — FORM INBOX, HOLDS FILES
| Field | Strapi type | Notes |
| --- | --- | --- |
| fullName | string, required, max 100 | **PII** |
| email | email, required, max 254 | **PII** |
| jobTitle, jobSlug | string, max 200 | `jobSlug` is a loose string, **not** a relation to `job` |
| notes | text, max 5000 | |
| **cv** | **media**, single, **required**, `allowedTypes: ["files"]` | **CV documents — sensitive PII** |
| **coverLetter** | **media**, single, `allowedTypes: ["files"]` | **sensitive PII** |
| status | enumeration `new\|reviewing\|interviewing\|rejected\|hired`, default `new`, required | |

#### ⚠ `summit-application` (`summit_applications`) — FORM INBOX
| Field | Strapi type | Notes |
| --- | --- | --- |
| name | string, required, max 100 | **PII** |
| email | email, required, max 254 | **PII** |
| link, role, hardest | string | |
| wouldHide | text, required, max 2000 | |
| runSummary | text, max 2000 | client-recorded, untrusted |
| status | enumeration `new\|read\|replied\|archived`, default `new`, required | |

### 1.3 Shared components (`cms/src/components/shared/`)

| Component | Fields | Used by |
| --- | --- | --- |
| `shared.seo` | metaTitle (string), metaDescription (text) | homepage, about-page, careers-page, article, service, project |
| `shared.stat` | value (string), label (string) | homepage, about-page, project.results, service.caseStudyResults |
| `shared.feature` | title (string), description (text), icon (string) | homepage.industries, homepage.whyUs, about-page.values, careers-page.cultureValues, careers-page.benefits, service.benefits |
| `shared.process-step` | title (string), description (text) | homepage.processSteps, careers-page.hiringSteps, service.processSteps |
| `shared.milestone` | year (string), title (string), description (text) | about-page.milestones |
| `shared.faq` | question (string), answer (text) | service.faqs |
| **`shared.team-member`** | name (string), role (string), bio (text), funFact (string) | **about-page.team only** |

---

## 2. Target Sanity schema plan

Naming: Strapi kebab-case → Sanity camelCase. Documents in `sanity-studio/schemas/documents/`, objects in `sanity-studio/schemas/objects/`.

### 2.1 Object types (from Strapi components)

| Sanity object | Fields |
| --- | --- |
| `seo` | metaTitle (string), metaDescription (text, rows 3) |
| `stat` | value (string), label (string) |
| `feature` | title (string), description (text), icon (string) |
| `processStep` | title (string), description (text) |
| `milestone` | year (string), title (string), description (text) |
| `faq` | question (string), answer (text) |
| **`teamMember`** | name (string), role (string), bio (text), funFact (string), **`userImage` (image, hotspot, + alt required + caption)** |

Every repeatable component becomes `type: 'array', of: [{ type: '<object>' }]`. Sanity generates `_key` per array item — the migrator must supply a stable `_key` (see §5.4).

### 2.2 Document types

**Singletons** (`global`, `homepage`, `aboutPage`, `careersPage`, `privacyPolicy`, `termsOfService`) — Sanity has no native singleton kind. Enforce with a fixed `_id` plus a Structure Builder list that exposes exactly one editable doc, and `__experimental_actions: ['update','publish']` to block create/delete.

| Sanity doc | `_id` | Notes |
| --- | --- | --- |
| `global` | `global` | flat strings; `email` → `type: 'string'` with an email regex `Rule` |
| `homepage` | `homepage` | arrays of `stat`/`processStep`/`feature`, one `seo` |
| `aboutPage` | `aboutPage` | includes `team: array of teamMember` |
| `careersPage` | `careersPage` | |
| `privacyPolicy` | `privacyPolicy` | `content` → **Portable Text** (`array of block`) |
| `termsOfService` | `termsOfService` | `content` → **Portable Text** |

**Collections**

| Sanity doc | `_id` pattern | Key design notes |
| --- | --- | --- |
| `author` | `author-<strapiId>` | **+ `userImage`** (§7) |
| `category` | `category-<strapiId>` | `slug` → `type: 'slug'` |
| `article` | `article-<strapiId>` | `content` → Portable Text; `category`/`author` → `reference` |
| `service` | `service-<strapiId>` | no `projects` field (§6) |
| `project` | `project-<strapiId>` | `service` → `reference` |
| `job` | `job-<strapiId>` | `type` → renamed `employmentType` |
| `testimonial` | `testimonial-<strapiId>` | |
| `faqItem` | `faqItem-<strapiId>` | |
| `contactSubmission` ⚠ | `contactSubmission-<strapiId>` | **excluded pending decision — see OPEN QUESTIONS Q1** |
| `jobApplication` ⚠ | `jobApplication-<strapiId>` | **excluded pending decision — Q1** |
| `summitApplication` ⚠ | `summitApplication-<strapiId>` | **excluded pending decision — Q1** |

All Strapi `uid` fields → Sanity `slug` with `options.source` pointing at the same target field, so future authoring behaves the same.

---

## 3. Field mapping table

Transform legend: **direct** = copy value unchanged.

### global
| Strapi | Sanity | Transform |
| --- | --- | --- |
| siteName, tagline, phone, address | same | direct (string) |
| email | email | direct; add `Rule.regex(email)` — Strapi typed it `string`, so existing data may be malformed |
| mapEmbedUrl | mapEmbedUrl | direct (text → string, rows 2) |
| linkedinUrl, twitterUrl, githubUrl | same | direct; add `Rule.uri({scheme:['http','https']})` |
| footerText | footerText | direct (text) |

### homepage
| Strapi | Sanity | Transform |
| --- | --- | --- |
| heroEyebrow, heroTitle, missionTitle, processTitle, industriesTitle, whyUsTitle | same | direct |
| heroSubtitle, missionText | same | direct (text) |
| stats[] | stats[] | array of `stat` object; add `_key` |
| processSteps[] | processSteps[] | array of `processStep`; add `_key` |
| industries[], whyUs[] | same | array of `feature`; add `_key` |
| seo | seo | object; drop Strapi's `id` |

### aboutPage
| Strapi | Sanity | Transform |
| --- | --- | --- |
| heroTitle, storyTitle, globalTitle, milestonesTitle, valuesTitle | same | direct |
| heroText, storyText, globalText | same | direct |
| milestones[] | milestones[] | array of `milestone`; `_key` |
| values[] | values[] | array of `feature`; `_key` |
| **team[]** | **team[]** | array of `teamMember`; `_key`; **`userImage` left unset** (§7) |
| stats[] | stats[] | array of `stat`; `_key` |
| seo | seo | object |

### careersPage
| Strapi | Sanity | Transform |
| --- | --- | --- |
| heroTitle, cultureTitle, benefitsTitle, hiringTitle | same | direct |
| heroText | heroText | direct |
| cultureValues[], benefits[] | same | array of `feature`; `_key` |
| hiringSteps[] | hiringSteps[] | array of `processStep`; `_key` |
| seo | seo | object |

### privacyPolicy / termsOfService
| Strapi | Sanity | Transform |
| --- | --- | --- |
| title | title | direct |
| updatedDate | updatedDate | `type: 'date'`, `YYYY-MM-DD` — direct, no zone conversion |
| **content** | **content** | **Markdown → Portable Text** (§5.1) |

### article
| Strapi | Sanity | Transform |
| --- | --- | --- |
| title | title | direct |
| slug (uid) | slug | `{_type:'slug', current: <value>}` |
| excerpt | excerpt | direct |
| **content** | **content** | **Markdown → Portable Text** (§5.1) |
| publishedDate | publishedDate | `type: 'date'`; direct |
| readingTime | readingTime | direct (number); `Rule.integer().positive()` |
| featured | featured | direct (boolean, default false) |
| **category** | **category** | `{_type:'reference', _ref:'category-<strapiId>'}` (§6) |
| **author** | **author** | `{_type:'reference', _ref:'author-<strapiId>'}` (§6) |
| seo | seo | object |

### author
| Strapi | Sanity | Transform |
| --- | --- | --- |
| name | name | direct, required |
| role | role | direct |
| bio | bio | direct (text) |
| **— (none)** | **`userImage`** | **NEW FIELD — leave UNSET on migration (§7)** |

### category
| Strapi | Sanity | Transform |
| --- | --- | --- |
| name | name | direct |
| slug (uid) | slug | `{_type:'slug', current: <value>}` |

### service
| Strapi | Sanity | Transform |
| --- | --- | --- |
| name | name | direct |
| slug (uid) | slug | slug object |
| icon | icon | direct (lucide name string — frontend resolves it) |
| order | order | direct (number) |
| tagline, excerpt, overview | same | direct |
| offerings (json) | offerings | `string[]` → `array of {type:'string'}`; **no `_key` needed for primitives** |
| benefits[] | benefits[] | array of `feature`; `_key` |
| processSteps[] | processSteps[] | array of `processStep`; `_key` |
| caseStudyTitle, caseStudySummary | same | direct |
| caseStudyResults[] | caseStudyResults[] | array of `stat`; `_key` |
| faqs[] | faqs[] | array of `faq`; `_key` |
| **projects** (reverse rel) | **— omitted —** | **do not migrate**; derive via GROQ (§6.2) |
| seo | seo | object |

### project
| Strapi | Sanity | Transform |
| --- | --- | --- |
| title | title | direct |
| slug (uid) | slug | slug object |
| client, industry, year | same | direct; `year` stays a **string** (matches source) |
| featured | featured | direct (boolean) |
| summary, challenge, approach, solution | same | direct (4 separate text fields — do NOT merge) |
| results[] | results[] | array of `stat`; `_key` |
| tags (json) | tags | `string[]` → `array of {type:'string'}` |
| **service** | **service** | `{_type:'reference', _ref:'service-<strapiId>'}` (§6) |
| testimonialQuote, testimonialAuthor, testimonialRole | same | direct — stays denormalised, **not** a reference to `testimonial` |
| seo | seo | object |

### job
| Strapi | Sanity | Transform |
| --- | --- | --- |
| title | title | direct |
| slug (uid) | slug | slug object |
| department, location | same | direct |
| **type** | **employmentType** | **RENAMED** — `type` is too close to Sanity's `_type`; frontend read sites must be updated |
| postedDate | postedDate | `type: 'date'`; direct |
| summary, description | same | direct |
| responsibilities, requirements, niceToHave (json) | same | `string[]` → `array of {type:'string'}` each |

### testimonial
| Strapi | Sanity | Transform |
| --- | --- | --- |
| quote | quote | direct, required |
| authorName, authorRole, company | same | direct (stay flat strings) |
| featured | featured | direct |
| order | order | direct (number) |

### faqItem
| Strapi | Sanity | Transform |
| --- | --- | --- |
| question | question | direct, required |
| answer | answer | direct |
| category | category | direct **string** — a label, not a reference |
| order | order | direct (number) |

### ⚠ contactSubmission / jobApplication / summitApplication
Mapping is mechanical (all scalars + enums → `string` with `options.list`; `status` keeps its enum values and default).
`jobApplication.cv` / `.coverLetter` → `type: 'file'` (**not** `image`).
**Blocked on Q1 — do not migrate until answered.**

---

## 4. Asset strategy

**The short version: there is almost nothing to migrate.**

Strapi's media library is referenced by exactly two fields, both on `job-application`, both `allowedTypes: ["files"]` — uploaded CVs and cover letters. **There is not one image field in the entire Strapi schema.** All site imagery is currently static/coded in the frontend, not CMS-managed.

Consequences:

1. **No `client.assets.upload('image', ...)` calls are needed for any editorial type.** The `content-migrator` agent's asset rules apply only if Q1 resolves in favour of migrating `jobApplication`.
2. If `jobApplication` *is* migrated, its two fields upload as **files, not images**:
   `client.assets.upload('file', stream, { filename, contentType })` → reference `{_type:'file', asset:{_type:'reference', _ref: asset._id}}`.
   Strapi's upload plugin is capped at 10MB (`cms/config/plugins.ts`), so no chunking concerns.
3. **Alt text:** Strapi's media entity carries `alternativeText` and `caption`. Neither is populated for CVs and neither is meaningful on a file asset — nothing to preserve. Alt text becomes relevant only for `userImage` (§7), which is authored fresh in Sanity.
4. **Fetching:** Strapi upload URLs are relative (`/uploads/...`). Prefix with `STRAPI_URL` before download. Send the API token — the CV files sit behind the upload plugin, not the public role.
5. **Idempotency:** hash each downloaded file (sha256) and keep a `assetHash → sanityAssetId` map in `.migration-state/assets.json`, so a re-run does not create duplicate assets. Sanity dedupes identical images by default but **not** files; do not rely on it.

**Going forward:** `userImage` is the project's first CMS-managed image. Its `hotspot: true` and required `alt` set the pattern for every image field added later.

---

## 5. Transform details

### 5.1 Rich text → Portable Text
Three fields: `article.content`, `privacyPolicy.content`, `termsOfService.content`.

Strapi 5 `richtext` stores a **Markdown string** (not the newer blocks JSON — this project uses the classic richtext editor). Pipeline:

```
markdown string → @portabletext/block-tools htmlToBlocks(marked(md), { schema: blockContentSchema })
```
Use `@sanity/block-tools` (or its successor `@portabletext/block-tools`) with a **JSDOM** parser, compiled against the actual `blockContent` schema type so unknown marks are not silently dropped.

Must survive: headings h2–h4, bold, italic, links (`_type: 'link'` annotation with `href`), bullet/numbered lists, blockquotes, inline code, code blocks.
**Images embedded in Markdown:** none expected (no media fields feed these editors), but the converter must **fail loudly** if it encounters `![...]()` rather than drop it.
Log a per-document character-count delta (source Markdown vs flattened Portable Text) to `MIGRATION_LOG.md`; a delta beyond ~15% means formatting was lost.

### 5.2 `uid` → `slug`
`"my-post"` → `{ "_type": "slug", "current": "my-post" }`. Preserve the value exactly — these are live URLs (`/blog/[slug]`, `/services/[slug]`, `/work/[slug]`, `/careers/[slug]`). **Any slug change is a broken production URL.**

### 5.3 `json` (`string[]`) → array of string
`service.offerings`, `project.tags`, `job.responsibilities`, `job.requirements`, `job.niceToHave`. Confirmed `string[]` in `frontend/src/lib/types.ts`. Guard: if a row holds a non-array or array-of-object, log it and skip the field rather than writing garbage.

### 5.4 Component arrays → object arrays + `_key`
Sanity requires a unique `_key` on every array-of-object item. Strapi component rows carry a numeric `id` — use `_key: String(component.id)`. If absent, fall back to `${docId}-${fieldName}-${index}`. **Never random UUIDs** — they break idempotent re-runs.

### 5.5 Dates
`date` fields (`publishedDate`, `postedDate`, `updatedDate`) are date-only, no zone. Sanity `type: 'date'` stores `YYYY-MM-DD`. Copy the string verbatim — **do not** parse to `Date` and re-serialise, that introduces off-by-one via local-zone shifts.

### 5.6 Booleans / integers
`featured` defaults to `false` in Strapi; write explicit `false` rather than omitting, so GROQ filters on `featured == true` behave. Integers (`order`, `readingTime`) → Sanity `number`.

---

## 6. Reference strategy

### 6.1 Deterministic IDs
Every document gets `_id = "<type>-<strapiNumericId>"` (e.g. `author-3`, `service-11`). This makes references resolvable **without a lookup table** and makes the whole migration **idempotent** — re-running `createOrReplace` converges instead of duplicating.

Note Strapi 5 has both `id` (numeric) and `documentId` (string). **Use the numeric `id`**, because relation payloads expose it consistently across the REST API's populate shapes. Record both in the log for traceability.

### 6.2 The three edges

| Strapi relation | Direction | Sanity result |
| --- | --- | --- |
| `article.category` manyToOne → category | owning | `category: {_type:'reference', _ref:'category-<id>'}` |
| `article.author` manyToOne → author | owning | `author: {_type:'reference', _ref:'author-<id>'}` |
| `project.service` manyToOne → service (`inversedBy: projects`) | **owning** | `service: {_type:'reference', _ref:'service-<id>'}` |
| `service.projects` oneToMany → project (`mappedBy: service`) | **inverse** | **NOT migrated.** Sanity has no inverse refs. |

`service.projects` is derived at read time:
```groq
*[_type == "service" && slug.current == $slug][0]{
  ...,
  "projects": *[_type == "project" && references(^._id)] | order(featured desc, title asc)
}
```
This is a **frontend change** — `frontend/src/lib/content.ts` currently gets `projects` populated by Strapi. Track it as migration follow-up work.

### 6.3 Ordering and integrity
Because references must point at existing documents, migrate in dependency order (§9). If a Strapi row has a dangling relation (deleted target), **omit the reference field and log it** — never write a `_ref` to a nonexistent `_id`, it fails validation on publish.

Set `strengthenOnPublish`/weak refs? No — all three edges are genuine required-ish relations. Use strong references, and let the ordering guarantee they resolve.

### 6.4 Non-relations that look like relations (do not "fix" these)
- `project.testimonialAuthor/Role/Quote` — denormalised strings, **not** → `testimonial`.
- `jobApplication.jobSlug` — loose string, **not** → `job`.
- `faqItem.category` — free-text label, **not** → `category`.
- `testimonial.authorName` — string, **not** → `author`.

Preserving these as-is is deliberate. Converting them is a content-model change, out of scope for a migration.

---

## 7. The `userImage` addition (NEW — not in Strapi)

**Requirement:** the `author` type *and* any team/people/person type gain a `userImage` field: Sanity image, hotspot enabled, with alt text and caption.

**Important structural finding:** Strapi has **no `team-member` content type**. "Team member" exists only as the repeatable **component** `shared.team-member`, embedded in `about-page.team`. There is no `person`/`people`/`staff` type either. So the requirement lands in two places:

| Where | Sanity kind | Field |
| --- | --- | --- |
| `author` | **document** | `userImage` |
| `teamMember` | **object** (inline in `aboutPage.team[]`) | `userImage` |

Identical definition in both:

```ts
defineField({
  name: 'userImage',
  title: 'User Image',
  type: 'image',
  options: { hotspot: true },
  fields: [
    defineField({
      name: 'alt',
      title: 'Alternative text',
      type: 'string',
      description: 'Describes the image for screen readers and when the image fails to load.',
      validation: (Rule) => Rule.required(),
    }),
    defineField({ name: 'caption', title: 'Caption', type: 'string' }),
  ],
})
```

**Rules:**
- **Leave UNSET on every migrated document.** No placeholder, no empty object, no null asset — omit the key entirely. Editors populate it after migration.
- `alt` is `required()` **at the field level**, which only fires once an image is uploaded — it will not block migrated author/team docs that have no image. Verify this holds in the Studio before declaring the schema done; if Sanity flags empty authors as invalid, downgrade to a custom rule that requires `alt` only when `asset` is present.
- The `verifier` agent checks the field is **present in the schema**, not that it has a value.
- Because `teamMember` is an inline object, its image lives inside `aboutPage` — the asset is still a first-class Sanity asset, only the reference is nested.

**Frontend impact (follow-up, not migration):** `about-page` team rendering and any author byline must be updated to read `userImage` and use Sanity's image URL builder with hotspot/crop.

---

## 8. i18n and draft/published strategy

### 8.1 i18n — NOT APPLICABLE
`@strapi/plugin-i18n` is not installed and no schema sets `pluginOptions.i18n.localized`. This is a single-locale (English) project. **No locale handling, no `@sanity/document-internationalization`, no `__i18n_lang` fields.** Do not build translation machinery for content that has none.

If localisation is wanted later, do it as a separate project on the Sanity side — retrofitting it during a migration doubles the risk surface for no benefit.

### 8.2 Draft/published — SOURCE HAS NONE, TARGET GETS IT FREE
All 17 Strapi types set `draftAndPublish: false`. Every row is live; there are no draft rows to preserve, and no `publishedAt` column to map.

Migration behaviour: **write every document as published** — plain `_id` with no `drafts.` prefix. Sanity's Content Lake keeps drafts as `drafts.<id>`; by writing only the bare ID, everything lands published, matching the source exactly.

Going forward Sanity gives editors draft/publish for free. That is a **gain**, not a mapping concern. `article.publishedDate` is an editorial display date, unrelated to publish state — keep it as data.

**Do not** use `client.createOrReplace` on `drafts.*` IDs. Use the published ID; a stray draft would shadow the published doc in the Studio.

---

## 9. Order of operations

Dependency graph is shallow: `article` depends on `category` + `author`; `project` depends on `service`. Everything else is independent.

**Phase 0 — setup (human)**
1. Scaffold `sanity-studio` (§0). Record projectId/dataset/token.
2. `npm i -D @sanity/client @portabletext/block-tools jsdom marked p-limit dotenv` in the migration workspace.

**Phase 1 — schemas (agent: `sanity-schema-writer`)**
3. Write all 7 object types + `blockContent`. Objects first — documents reference them.
4. Write all document types (incl. `userImage` on `author` + `teamMember`). Wire `schemas/index.ts`. Build green.

**Phase 2 — leaf content, no dependencies (agent: `content-migrator`, one type per run)**
5. `category`
6. `author`
7. `service`
8. `job`
9. `testimonial`
10. `faqItem`

**Phase 3 — dependent content**
11. `project` — needs `service` (step 7)
12. `article` — needs `category` (5) + `author` (6)

**Phase 4 — singletons** (independent; last because they're the least risky and benefit from a warmed-up pipeline)
13. `global`
14. `homepage`
15. `aboutPage` — carries `team[]` with unset `userImage`
16. `careersPage`
17. `privacyPolicy`, `termsOfService` — the other two Portable Text conversions

**Phase 5 — gated on Q1**
18. `contactSubmission`, `jobApplication` (+ file assets), `summitApplication` — **only if the answer is "migrate"**

**Phase 6 — verification (agent: `verifier`)**
19. Counts, sampled diffs, reference resolution, asset resolution, `userImage` presence. PASS/FAIL per type → `MIGRATION_LOG.md`.

**Phase 7 — frontend cutover (separate work, NOT this migration)**
20. Swap `frontend/src/lib/strapi.ts` for a Sanity client; rewrite `content.ts` getters as GROQ; derive `service.projects` via `references()`; render Portable Text; rename `job.type` → `employmentType`; keep the seed-data fallback contract intact (CLAUDE.md).

---

## 10. Rollback plan

The migration is **additive and idempotent** — Strapi is never written to, never deleted from. Rollback is therefore cheap at every stage.

**Guarantees**
- Strapi + its Postgres database are **read-only** throughout. Export uses a **read-only API token**. No agent may hold a Strapi write token.
- Deterministic `_id`s (§6.1) mean re-running any phase converges rather than duplicating.
- The frontend keeps pointing at Strapi until Phase 7. Until then a broken Sanity dataset is invisible to production.

**Per-phase rollback**

| Failure | Rollback |
| --- | --- |
| Schema mistake (Phase 1) | Edit + rebuild. No content exists yet. `git revert` the schema commit. |
| One type imported wrong (Phase 2–5) | `sanity documents delete --dataset <ds> $(list of ids)`, or `*[_type=="<t>"]` bulk delete, then re-run that type. Nothing else is touched. |
| Widespread corruption | Restore the dataset from the pre-migration export (below). |
| Frontend cutover regression (Phase 7) | `git revert` the cutover commit — Strapi is still live and untouched. |

**Backups — mandatory, before each phase that writes**
```bash
# before Phase 2, and again before Phase 5
npx sanity dataset export production ./backups/sanity-$(date +%Y%m%d-%H%M%S).tar.gz
# restore
npx sanity dataset import ./backups/<file>.tar.gz production --replace
```

**Full-reset escape hatch** (dataset is disposable until cutover):
```bash
npx sanity dataset delete production && npx sanity dataset create production
```
This is safe **only before Phase 7**. After editors begin filling in `userImage` values, a reset destroys real human work that exists nowhere else — from that point, restore from export instead, and never `--replace` without one.

**Source snapshot** — take a Postgres dump before starting, so the source is reproducible even if someone edits Strapi mid-migration:
```bash
pg_dump "$DATABASE_URL" > ./backups/strapi-pre-migration.sql
```
Freeze Strapi editing for the duration, or accept that late edits need a delta re-run of the affected type.

---

## OPEN QUESTIONS

Nothing below is decided. No field has been silently dropped.

**Q1 — Do the three form-submission types migrate at all?** ⚠ *blocks Phase 5*
`contact-submission`, `job-application`, `summit-application` are operational inboxes, described in their own schemas as "Write-only over the REST API; read them here in the admin panel". They hold names, emails, phone numbers, free-text messages, and **uploaded CVs**.
**Recommendation: do NOT migrate them.** They are not editorial content; a headless CMS for a marketing site is the wrong home for applicant PII, and copying CVs into a second system widens the exposure surface and complicates any deletion request. Leave them in Strapi, or export to a private store and retire them with the Strapi instance.
Needed: your decision — migrate / leave in Strapi / archive-and-drop.

**Q2 — `job.type` rename.** Proposed `type` → `employmentType`, since a field literally named `type` next to Sanity's `_type` is a persistent readability and tooling hazard. Confirm — it requires a matching frontend change.

**Q3 — `project.testimonial*` and `testimonial` documents.** `project` carries three denormalised testimonial strings while a full `testimonial` collection exists separately. Plan keeps them separate (faithful migration). Converting `project` to reference `testimonial` is a genuine model improvement but is a **content-model change**, not a migration — do it after, if wanted.

**Q4 — `faqItem` (collection) vs `shared.faq` (component on `service`).** Two parallel FAQ mechanisms. Plan preserves both as-is. Consolidating is post-migration work.

**Q5 — `service.icon` / `feature.icon`.** Free-text lucide-react icon names resolved at runtime by `components/icon.tsx`. Kept as `string`. A Studio-side icon picker with a constrained `options.list` would be better authoring, but needs the canonical icon list. Defer?

**Q6 — Singleton enforcement style.** Plan assumes Structure Builder + fixed `_id` + restricted document actions. Confirm you want the Studio to *prevent* creating a second `homepage`, rather than relying on convention.

**Q7 — Which Strapi ID goes into `_id`?** Plan uses the **numeric `id`** (`author-3`). Strapi 5 also has an opaque `documentId`. Numeric is shorter, stable, and consistent across populate shapes; `documentId` is more "Strapi 5 native". Confirm numeric is fine.

**Q8 — Dataset name and visibility.** Plan assumes a single `production` dataset. If you want a `staging` dataset to rehearse the migration first (recommended — it makes Phase 2–5 rollback free), say so and the order of operations gains a dry-run pass. Also: public or private dataset?
