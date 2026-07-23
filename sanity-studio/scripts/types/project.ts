import { compact, toSlug, type TypeMigration } from '../lib/migration'
import type { SanityDoc } from '../lib/sanity'
import { fetchCollection, type StrapiEntry } from '../lib/strapi'

/**
 * PLAN.md §3 / §5.4 / §5.6 / §6.2 / §6.4 — project (depends on `service`, migrated first)
 *
 *   title (required), client, industry            → direct strings
 *   year (string, NOT a number)                    → direct string, copied verbatim
 *   slug (uid)                                      → {_type:'slug', current}
 *   featured (boolean, default false)              → direct boolean, `false` WRITTEN not omitted
 *   summary / challenge / approach / solution      → 4 SEPARATE plain-text fields, verbatim
 *                                                    (all `type:'text'` in the target schema —
 *                                                     NOT Portable Text, so no Markdown→PT)
 *   results[] (shared.stat)                         → array of `stat`, each `_key=String(id)`
 *   tags (json string[])                            → array of primitives, NO `_key`
 *   **service** (manyToOne relation, owning side)   → {_type:'reference', _ref:'service-<id>'}
 *                                                     — omitted when null, never a dangling ref
 *   testimonialQuote/Author/Role                    → DENORMALISED STRINGS (PLAN.md §6.4),
 *                                                     deliberately NOT references to `testimonial`
 *   seo (shared.seo, single)                        → object; null in every source row → omitted
 *   _id                                             → project-<strapi numeric id>
 *
 * **The service reference (PLAN.md §6.1/§6.2/§6.3).** The owning side of project ↔ service.
 * Uses the numeric Strapi `id` of the related service (`service-<id>`), which resolves against
 * documents migrated in the earlier `service` run without a lookup table. If a row's `service`
 * is null the key is omitted entirely — a `_ref` to a nonexistent `_id` fails validation on
 * publish (PLAN.md §6.3). `verify` re-reads Sanity and asserts every `service._ref` dereferences.
 *
 * **`featured: false` is WRITTEN, not omitted (PLAN.md §5.6).** `compact` strips only
 * `undefined`, so a boolean `false` survives — asserted in `map`, re-asserted in `verify` so a
 * GROQ filter on `featured == true` behaves against a real boolean on all documents.
 *
 * **`_key` (PLAN.md §5.4).** Every `results` item carries `_key = String(component.id)` — the
 * Strapi component row id, stable across re-runs so `createOrReplace` converges. Fallback
 * `${docId}-results-${index}` if a row somehow has no id. Never random UUIDs. Strapi's numeric
 * `id` is NOT copied into the object body: in Sanity `_key` is the identity.
 *
 * **`tags` is an array of primitives (PLAN.md §5.3).** Strings only, no `_key`. A json column is
 * schemaless; if a row holds anything but an array of strings, the FIELD is skipped and recorded
 * in `fieldWarnings` (surfaced in the report) rather than writing garbage — the document itself
 * still migrates.
 */

/** A repeatable Strapi component field and the Sanity object type it becomes. */
interface ComponentArraySpec {
  field: string
  sanityType: string
  fields: readonly string[]
  signature: string
}

/** `project` has exactly one component array: `results` (shared.stat). */
const COMPONENT_ARRAYS: readonly ComponentArraySpec[] = [
  { field: 'results', sanityType: 'stat', fields: ['value', 'label'], signature: 'value' },
]

const SEO_FIELDS = ['metaTitle', 'metaDescription'] as const

/** Scalar fields that must round-trip byte-for-byte from Strapi. */
const STRING_FIELDS = [
  'title',
  'client',
  'industry',
  'year',
  'summary',
  'challenge',
  'approach',
  'solution',
  'testimonialQuote',
  'testimonialAuthor',
  'testimonialRole',
] as const

/**
 * Field-level (not document-level) problems: a skipped json `tags` column, a coerced
 * `featured`. Collected here because the `TypeMigration` contract has no per-field channel —
 * `verify` folds them into the report so a silent skip cannot happen.
 */
const fieldWarnings: string[] = []

function optionalString(entry: StrapiEntry, field: string): string | undefined {
  const value = entry[field]
  if (value === undefined || value === null) return undefined
  if (typeof value !== 'string') {
    throw new Error(
      `project id=${entry.id}: '${field}' must be a string but was ${JSON.stringify(value)}`,
    )
  }
  // Empty string is not content; omitting it keeps `defined()` honest.
  return value === '' ? undefined : value
}

/**
 * `featured` → a real boolean, ALWAYS present (PLAN.md §5.6). Strapi declares `default: false`,
 * so every row should carry a boolean. A null/absent value is treated as that declared default
 * rather than dropped, because omitting the field would make
 * `*[_type=="project" && featured == true]` and `*[... && featured != true]` disagree.
 */
function mapFeatured(entry: StrapiEntry): boolean {
  const raw = entry.featured
  if (typeof raw === 'boolean') return raw
  if (raw === undefined || raw === null) {
    fieldWarnings.push(
      `\`project-${entry.id}\`.featured: source held ${JSON.stringify(
        raw,
      )}; wrote the Strapi schema default \`false\` rather than omitting the field (PLAN.md §5.6).`,
    )
    return false
  }
  // Some SQL drivers surface booleans as 0/1. Coerce, but never silently.
  if (raw === 0 || raw === 1) {
    fieldWarnings.push(
      `\`project-${entry.id}\`.featured: source held the integer ${raw}; coerced to \`${raw === 1}\` (PLAN.md §5.6).`,
    )
    return raw === 1
  }
  throw new Error(
    `project id=${entry.id}: 'featured' must be a boolean but was ${JSON.stringify(raw)}`,
  )
}

/** `_key` for one Strapi component row — PLAN.md §5.4. Deterministic, never random. */
function keyFor(row: Record<string, unknown>, docId: string, field: string, index: number): string {
  const id = row.id
  if (typeof id === 'number' && Number.isFinite(id)) return String(id)
  if (typeof id === 'string' && id !== '') return id
  return `${docId}-${field}-${index}`
}

/** Repeatable component → array of Sanity objects, each carrying a unique `_key`. */
function mapComponentArray(
  entry: StrapiEntry,
  spec: ComponentArraySpec,
  docId: string,
): Record<string, unknown>[] | undefined {
  const raw = entry[spec.field]
  if (raw === undefined || raw === null) return undefined
  if (!Array.isArray(raw)) {
    throw new Error(
      `project id=${entry.id}: '${spec.field}' must be an array but was ${JSON.stringify(raw)}`,
    )
  }
  if (raw.length === 0) return undefined

  const seen = new Set<string>()
  return raw.map((item, index) => {
    if (typeof item !== 'object' || item === null || Array.isArray(item)) {
      throw new Error(
        `project id=${entry.id}: ${spec.field}[${index}] is not an object (${JSON.stringify(item)})`,
      )
    }
    const row = item as Record<string, unknown>

    // Fail loudly on schema drift rather than dropping a field silently.
    const unknown = Object.keys(row).filter((k) => k !== 'id' && !spec.fields.includes(k))
    if (unknown.length > 0) {
      throw new Error(
        `project id=${entry.id}: ${spec.field}[${index}] carries unmapped attribute(s) ${unknown.join(
          ', ',
        )} — the mapper would drop them`,
      )
    }

    const key = keyFor(row, docId, spec.field, index)
    if (seen.has(key)) {
      throw new Error(
        `project id=${entry.id}: duplicate _key '${key}' in ${spec.field} — keys must be unique within an array`,
      )
    }
    seen.add(key)

    const out: Record<string, unknown> = { _key: key, _type: spec.sanityType }
    for (const field of spec.fields) {
      const value = row[field]
      if (value === undefined || value === null) continue
      if (typeof value !== 'string') {
        throw new Error(
          `project id=${entry.id}: ${spec.field}[${index}].${field} must be a string but was ${JSON.stringify(
            value,
          )}`,
        )
      }
      out[field] = value
    }
    // Strapi's numeric `id` is intentionally not copied — `_key` carries identity.
    return out
  })
}

/**
 * `tags` json column → array of plain strings. Primitives take NO `_key`. Returns `undefined`
 * (field omitted) when the value is absent, empty, or fails the guard (PLAN.md §5.3).
 */
function mapTags(entry: StrapiEntry): string[] | undefined {
  const raw = entry.tags
  if (raw === undefined || raw === null) return undefined

  if (!Array.isArray(raw)) {
    fieldWarnings.push(
      `\`project-${entry.id}\`.tags: SKIPPED — expected a json array of strings, source held ${JSON.stringify(
        raw,
      )} (PLAN.md §5.3).`,
    )
    return undefined
  }
  if (raw.length === 0) return undefined

  const bad = raw
    .map((value, index) => ({ value, index }))
    .filter(({ value }) => typeof value !== 'string')
  if (bad.length > 0) {
    fieldWarnings.push(
      `\`project-${entry.id}\`.tags: SKIPPED — ${bad.length}/${raw.length} item(s) are not strings, e.g. [${
        bad[0].index
      }] = ${JSON.stringify(bad[0].value)} (PLAN.md §5.3).`,
    )
    return undefined
  }

  // Order is content — copied as-is, no sorting or de-duplication.
  return raw as string[]
}

/**
 * `service` relation → `{_type:'reference', _ref:'service-<numericId>'}` (PLAN.md §6.1/§6.2).
 * Omitted (key absent) when null — never a `_ref` to a nonexistent `_id` (PLAN.md §6.3).
 */
function mapServiceRef(entry: StrapiEntry): { _type: 'reference'; _ref: string } | undefined {
  const raw = entry.service
  if (raw === undefined || raw === null) return undefined
  if (typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error(
      `project id=${entry.id}: 'service' must be an object relation but was ${JSON.stringify(raw)}`,
    )
  }
  const row = raw as Record<string, unknown>
  const id = row.id
  if (typeof id !== 'number' || !Number.isFinite(id)) {
    throw new Error(
      `project id=${entry.id}: 'service' relation carries no numeric id (${JSON.stringify(row.id)})`,
    )
  }
  return { _type: 'reference', _ref: `service-${id}` }
}

/** Single `shared.seo` component → object; Strapi's `id` is dropped. Null → undefined. */
function mapSeo(entry: StrapiEntry): Record<string, unknown> | undefined {
  const raw = entry.seo
  if (raw === undefined || raw === null) return undefined
  if (typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error(`project id=${entry.id}: 'seo' must be an object but was ${JSON.stringify(raw)}`)
  }
  const row = raw as Record<string, unknown>

  const unknown = Object.keys(row).filter(
    (k) => k !== 'id' && !SEO_FIELDS.includes(k as (typeof SEO_FIELDS)[number]),
  )
  if (unknown.length > 0) {
    throw new Error(
      `project id=${entry.id}: seo carries unmapped attribute(s) ${unknown.join(', ')}`,
    )
  }

  const out: Record<string, unknown> = { _type: 'seo' }
  for (const field of SEO_FIELDS) {
    const value = row[field]
    if (value === undefined || value === null) continue
    if (typeof value !== 'string') {
      throw new Error(
        `project id=${entry.id}: seo.${field} must be a string but was ${JSON.stringify(value)}`,
      )
    }
    out[field] = value
  }
  // An seo component with no populated field carries no information — omit the key.
  return Object.keys(out).length > 1 ? out : undefined
}

const project: TypeMigration = {
  type: 'project',
  source: 'projects',
  idPrefix: 'project',
  // Strapi 5 populates nothing by default. `service` is the owning relation, `results`/`seo`
  // are components. (No inverse relation on this side to worry about.)
  populate: ['results', 'seo', 'service'],

  map: (entry) => {
    const docId = `project-${entry.id}`

    const title = entry.title
    if (typeof title !== 'string' || title.trim() === '') {
      throw new Error(`project id=${entry.id}: 'title' is required but was ${JSON.stringify(title)}`)
    }
    const slug = toSlug(entry.slug)
    if (!slug) {
      throw new Error(
        `project id=${entry.id}: 'slug' is required but was ${JSON.stringify(entry.slug)}`,
      )
    }

    const doc = compact({
      _id: docId,
      _type: 'project',
      title,
      slug,
      client: optionalString(entry, 'client'),
      industry: optionalString(entry, 'industry'),
      // `year` is a STRING in Strapi (e.g. "2025") — copied verbatim, never parsed to a number.
      year: optionalString(entry, 'year'),
      featured: mapFeatured(entry),
      // Four SEPARATE narrative blocks — never merged (PLAN.md §3).
      summary: optionalString(entry, 'summary'),
      challenge: optionalString(entry, 'challenge'),
      approach: optionalString(entry, 'approach'),
      solution: optionalString(entry, 'solution'),
      results: mapComponentArray(entry, COMPONENT_ARRAYS[0], docId),
      tags: mapTags(entry),
      // Owning side of the project ↔ service edge (PLAN.md §6.2). Omitted when null.
      service: mapServiceRef(entry),
      // Denormalised strings — deliberately NOT references to `testimonial` (PLAN.md §6.4).
      testimonialQuote: optionalString(entry, 'testimonialQuote'),
      testimonialAuthor: optionalString(entry, 'testimonialAuthor'),
      testimonialRole: optionalString(entry, 'testimonialRole'),
      seo: mapSeo(entry),
    })

    // THE INVARIANT: `compact` strips only `undefined`, so `false` must have survived.
    if (typeof doc.featured !== 'boolean') {
      throw new Error(
        `project id=${entry.id}: 'featured' left the mapper as ${JSON.stringify(
          doc.featured,
        )} — it must be an explicit boolean, never omitted (PLAN.md §5.6)`,
      )
    }
    // The testimonial* fields must stay plain strings, never reference objects (PLAN.md §6.4).
    for (const field of ['testimonialQuote', 'testimonialAuthor', 'testimonialRole'] as const) {
      const value = doc[field]
      if (value !== undefined && typeof value !== 'string') {
        throw new Error(
          `project id=${entry.id}: '${field}' must stay a plain string, got ${JSON.stringify(
            value,
          )} (PLAN.md §6.4)`,
        )
      }
    }
    return doc
  },

  label: (entry) => (typeof entry.slug === 'string' ? entry.slug : undefined),
  labelHeading: 'slug',

  spotCheck: (fetched, mapped) => {
    const problems: string[] = []

    // slug round-tripped as {_type:'slug', current}.
    const slug = fetched.slug as { _type?: string; current?: string } | undefined
    if (!slug || typeof slug !== 'object') {
      problems.push(`\`${fetched._id}\`: slug is not an object (got ${JSON.stringify(slug)})`)
    } else {
      if (slug._type !== 'slug') {
        problems.push(
          `\`${fetched._id}\`: slug._type is ${JSON.stringify(slug._type)}, expected 'slug'`,
        )
      }
      if (typeof slug.current !== 'string' || slug.current === '') {
        problems.push(`\`${fetched._id}\`: slug.current is ${JSON.stringify(slug.current)}`)
      }
    }

    // `featured` present AND boolean on the stored document — the whole point of §5.6.
    if (!('featured' in fetched)) {
      problems.push(
        `\`${fetched._id}\`.featured: the field is absent from the stored document — \`false\` must be written, not omitted (PLAN.md §5.6).`,
      )
    } else if (typeof fetched.featured !== 'boolean') {
      problems.push(
        `\`${fetched._id}\`.featured is ${JSON.stringify(fetched.featured)} — not a boolean.`,
      )
    } else if (fetched.featured !== mapped.featured) {
      problems.push(
        `\`${fetched._id}\`.featured: mapped ${String(mapped.featured)}, read back ${String(
          fetched.featured,
        )}.`,
      )
    }

    // `service` reference shape (when the mapper intended one).
    const intendedService = mapped.service as { _ref?: string } | undefined
    const liveService = fetched.service as { _type?: string; _ref?: string } | undefined
    if (intendedService === undefined) {
      if (liveService !== undefined) {
        problems.push(
          `\`${fetched._id}\`.service: unexpected value ${JSON.stringify(liveService)} — source had no service (PLAN.md §6.3).`,
        )
      }
    } else if (!liveService || typeof liveService !== 'object') {
      problems.push(`\`${fetched._id}\`.service: expected a reference, read back ${JSON.stringify(liveService)}`)
    } else {
      if (liveService._type !== 'reference') {
        problems.push(
          `\`${fetched._id}\`.service._type is ${JSON.stringify(liveService._type)}, expected 'reference'`,
        )
      }
      if (liveService._ref !== intendedService._ref) {
        problems.push(
          `\`${fetched._id}\`.service._ref is ${JSON.stringify(liveService._ref)}, expected ${JSON.stringify(intendedService._ref)}`,
        )
      }
      if (typeof liveService._ref === 'string' && !liveService._ref.startsWith('service-')) {
        problems.push(
          `\`${fetched._id}\`.service._ref ${JSON.stringify(liveService._ref)} does not point at a \`service-*\` document.`,
        )
      }
    }

    // `results`: `_key` present, unique, item order preserved, primitives never keyed.
    for (const spec of COMPONENT_ARRAYS) {
      const live = fetched[spec.field]
      const intended = mapped[spec.field] as Record<string, unknown>[] | undefined
      if (intended === undefined) {
        if (live !== undefined) {
          problems.push(`\`${fetched._id}\`.${spec.field}: unexpected value ${JSON.stringify(live)}`)
        }
        continue
      }
      if (!Array.isArray(live)) {
        problems.push(
          `\`${fetched._id}\`.${spec.field}: expected an array, read back ${JSON.stringify(live)}`,
        )
        continue
      }
      if (live.length !== intended.length) {
        problems.push(
          `\`${fetched._id}\`.${spec.field}: ${live.length} item(s) stored, ${intended.length} mapped`,
        )
      }
      const keys = new Set<string>()
      live.forEach((item, index) => {
        if (typeof item !== 'object' || item === null || Array.isArray(item)) {
          problems.push(`\`${fetched._id}\`.${spec.field}[${index}] is not an object`)
          return
        }
        const row = item as Record<string, unknown>
        const key = row._key
        if (typeof key !== 'string' || key === '') {
          problems.push(
            `\`${fetched._id}\`.${spec.field}[${index}] has no usable _key (${JSON.stringify(key)})`,
          )
          return
        }
        if (keys.has(key)) {
          problems.push(`\`${fetched._id}\`.${spec.field}: duplicate _key '${key}'`)
        }
        keys.add(key)
        if ('id' in row) {
          problems.push(
            `\`${fetched._id}\`.${spec.field}[${index}] still carries Strapi's \`id\` — _key should carry identity`,
          )
        }
        const want = intended[index]
        if (want && row._key !== want._key) {
          problems.push(
            `\`${fetched._id}\`.${spec.field}[${index}]: _key '${String(
              row._key,
            )}' but source order expects '${String(want._key)}' — item order differs from Strapi`,
          )
        }
      })
    }

    // tags: primitives only, no `_key`.
    const tags = fetched.tags
    if (tags !== undefined) {
      if (!Array.isArray(tags)) {
        problems.push(`\`${fetched._id}\`.tags: expected an array`)
      } else {
        tags.forEach((value, index) => {
          if (typeof value !== 'string') {
            problems.push(
              `\`${fetched._id}\`.tags[${index}] is ${JSON.stringify(
                value,
              )} — must be a plain string with no _key`,
            )
          }
        })
      }
    }

    // The testimonial* fields stayed strings — no accidental reference objects (PLAN.md §6.4).
    for (const field of ['testimonialQuote', 'testimonialAuthor', 'testimonialRole'] as const) {
      const value = fetched[field]
      if (value !== undefined && typeof value !== 'string') {
        problems.push(
          `\`${fetched._id}\`.${field} is ${JSON.stringify(
            value,
          )} — must stay a plain string (PLAN.md §6.4).`,
        )
      }
    }

    return problems
  },

  /**
   * Whole-type assertions after the write. Strapi is re-read here rather than reusing mapper
   * output, so every value is compared SOURCE → TARGET. The load-bearing check is reference
   * integrity: every `service._ref` must dereference to an existing `service-*` document.
   */
  verify: async (client) => {
    const mismatches: string[] = []
    const notes: string[] = []

    const [total, withFeatured, featuredTrue, featuredFalse, withSeo, withService, draftIds] =
      await Promise.all([
        client.fetch<number>('count(*[_type == "project"])'),
        client.fetch<number>('count(*[_type == "project" && defined(featured)])'),
        client.fetch<number>('count(*[_type == "project" && featured == true])'),
        client.fetch<number>('count(*[_type == "project" && featured == false])'),
        client.fetch<number>('count(*[_type == "project" && defined(seo)])'),
        client.fetch<number>('count(*[_type == "project" && defined(service)])'),
        client.fetch<number>('count(*[_type == "project" && _id in path("drafts.**")])'),
      ])

    if (draftIds !== 0) {
      mismatches.push(`${draftIds} \`project\` document(s) carry a \`drafts.*\` id — PLAN.md §8.2.`)
    }

    // --- CRITICAL: reference integrity ------------------------------------------
    // A dangling ref is one where `service` is defined but `service->` dereferences to null.
    const dangling = await client.fetch<{ _id: string; ref: string }[]>(
      '*[_type == "project" && defined(service) && !defined(service->._id)]{_id, "ref": service._ref}',
    )
    for (const row of dangling) {
      mismatches.push(
        `\`${row._id}\`.service._ref \`${row.ref}\` is DANGLING — no such document exists in Sanity (PLAN.md §6.3).`,
      )
    }
    // Every resolved ref must point at a `service` document, not some other type.
    // (The prefix is checked in JS below — GROQ's `match` tokenizes on the hyphen, so
    // `service._ref match "service-*"` is unreliable for `service-<numericId>` ids.)
    const wrongTargetType = await client.fetch<{ _id: string; ref: string }[]>(
      '*[_type == "project" && defined(service) && service->._type != "service"]{_id, "ref": service._ref}',
    )
    for (const row of wrongTargetType) {
      mismatches.push(
        `\`${row._id}\`.service._ref \`${row.ref}\` resolves to a non-\`service\` document.`,
      )
    }
    // Full resolution table for the report.
    const resolved = await client.fetch<
      { _id: string; ref: string | null; targetId: string | null; targetSlug: string | null }[]
    >(
      '*[_type == "project"]{_id, "ref": service._ref, "targetId": service->._id, "targetSlug": service->slug.current} | order(_id asc)',
    )
    // Deterministic-id form (`service-<numericId>`) — asserted in JS, not GROQ.
    for (const r of resolved) {
      if (r.ref !== null && !r.ref.startsWith('service-')) {
        mismatches.push(
          `\`${r._id}\`.service._ref \`${r.ref}\` does not use the deterministic \`service-<id>\` id form (PLAN.md §6.1).`,
        )
      }
    }

    const stored = await client.fetch<SanityDoc[]>(
      '*[_type == "project"]{...} | order(_id asc)',
      {},
    )
    const storedById = new Map(stored.map((doc) => [doc._id, doc]))

    // --- fresh Strapi read: the authority for every value -----------------------
    const { entries } = await fetchCollection('projects', {
      populate: ['results', 'seo', 'service'],
    })

    const sourceTrue = entries.filter((entry) => entry.featured === true).length
    const sourceFalse = entries.filter(
      (entry) => entry.featured === false || entry.featured === undefined || entry.featured === null,
    ).length
    const sourceWithService = entries.filter(
      (entry) => entry.service !== undefined && entry.service !== null,
    ).length
    const sourceWithSeo = entries.filter(
      (entry) => entry.seo !== undefined && entry.seo !== null,
    ).length

    if (withFeatured !== entries.length) {
      mismatches.push(
        `\`count(*[_type=="project" && defined(featured)])\` = ${withFeatured} but ${entries.length} source row(s) exist — \`featured: false\` was dropped instead of written (PLAN.md §5.6).`,
      )
    }
    if (featuredTrue !== sourceTrue) {
      mismatches.push(
        `\`count(*[_type=="project" && featured == true])\` = ${featuredTrue} but ${sourceTrue} Strapi row(s) have \`featured: true\`.`,
      )
    }
    if (featuredFalse !== sourceFalse) {
      mismatches.push(
        `\`count(*[_type=="project" && featured == false])\` = ${featuredFalse} but ${sourceFalse} Strapi row(s) have \`featured: false\`.`,
      )
    }
    if (withService !== sourceWithService) {
      mismatches.push(
        `\`count(*[_type=="project" && defined(service)])\` = ${withService} but ${sourceWithService} Strapi row(s) have a non-null \`service\` relation.`,
      )
    }
    if (withSeo !== sourceWithSeo) {
      mismatches.push(
        `\`count(*[_type=="project" && defined(seo)])\` = ${withSeo} but ${sourceWithSeo} Strapi row(s) have a non-null \`seo\` — null must be omitted, not written (PLAN.md §3).`,
      )
    }

    let stringsCompared = 0
    let nonAsciiChars = 0
    const nonAsciiSamples = new Set<string>()
    let resultsArraysOrdered = 0
    let resultItems = 0
    let strayStrapiIds = 0
    let tagArraysOrdered = 0
    let tagItems = 0
    let nonStringTags = 0
    const refRoundTrip: string[] = []
    const perDocCounts: string[] = []

    for (const entry of entries) {
      const id = `project-${entry.id}`
      const doc = storedById.get(id)
      if (!doc) {
        mismatches.push(`\`${id}\` is missing from Sanity during the source comparison.`)
        continue
      }

      // Scalars, compared as strings against the live Strapi payload.
      for (const field of STRING_FIELDS) {
        const source = entry[field]
        const target = doc[field]
        if (typeof source !== 'string' || source === '') {
          if (target !== undefined) {
            mismatches.push(
              `\`${id}\`.${field}: Strapi holds ${JSON.stringify(
                source,
              )} yet Sanity stored ${JSON.stringify(target)}.`,
            )
          }
          continue
        }
        stringsCompared += 1
        for (const ch of source) {
          if (ch.codePointAt(0)! > 127) {
            nonAsciiChars += 1
            nonAsciiSamples.add(`U+${ch.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')}`)
          }
        }
        if (target !== source) {
          mismatches.push(
            `\`${id}\`.${field}: Strapi ${JSON.stringify(source)} vs Sanity ${JSON.stringify(
              target,
            )} — byte-exact round-trip failed.`,
          )
        }
      }

      // slug shape + value.
      const slug = doc.slug as { _type?: string; current?: string } | undefined
      if (!slug || typeof slug !== 'object' || slug._type !== 'slug' || !slug.current) {
        mismatches.push(`\`${id}\`.slug is not a {_type:'slug',current} object: ${JSON.stringify(slug)}`)
      }
      if (typeof entry.slug === 'string' && slug?.current !== entry.slug) {
        mismatches.push(
          `\`${id}\`.slug.current is ${JSON.stringify(slug?.current)} but Strapi slug is ${JSON.stringify(
            entry.slug,
          )} — slugs are live URLs (PLAN.md §5.2).`,
        )
      }

      // service reference, per document against the source relation id.
      const sourceService = entry.service as Record<string, unknown> | null | undefined
      const storedService = doc.service as { _ref?: string } | undefined
      if (sourceService === null || sourceService === undefined) {
        if (storedService !== undefined) {
          mismatches.push(
            `\`${id}\`.service: Strapi relation is null yet Sanity stored ${JSON.stringify(storedService)}.`,
          )
        }
        refRoundTrip.push(`\`${id}\` (no service)`)
      } else {
        const expectedRef = `service-${sourceService.id}`
        if (storedService?._ref !== expectedRef) {
          mismatches.push(
            `\`${id}\`.service._ref is ${JSON.stringify(storedService?._ref)} but Strapi relation id ${JSON.stringify(
              sourceService.id,
            )} implies ${JSON.stringify(expectedRef)}.`,
          )
        }
        refRoundTrip.push(`\`${id}\` → \`${expectedRef}\``)
      }

      // results: content + order + primitiveness.
      const sourceResults = (entry.results ?? []) as Record<string, unknown>[]
      const targetResults = (doc.results ?? []) as Record<string, unknown>[]
      for (const item of targetResults) {
        resultItems += 1
        if ('id' in (item ?? {})) strayStrapiIds += 1
      }
      const sourceResultSig = sourceResults.map((row) => `${row.id}:${String(row.value)}:${String(row.label)}`)
      const targetResultSig = targetResults.map(
        (row) => `${row._key}:${String(row.value)}:${String(row.label)}`,
      )
      if (JSON.stringify(sourceResultSig) !== JSON.stringify(targetResultSig)) {
        mismatches.push(
          `\`${id}\`.results: order/content differs from Strapi — source ${JSON.stringify(
            sourceResultSig,
          )} vs stored ${JSON.stringify(targetResultSig)}`,
        )
      } else {
        resultsArraysOrdered += 1
      }

      // tags: content + order + primitiveness.
      const sourceTags = entry.tags
      const targetTags = doc.tags
      const targetTagArray = Array.isArray(targetTags) ? targetTags : []
      for (const item of targetTagArray) {
        tagItems += 1
        if (typeof item !== 'string') nonStringTags += 1
      }
      const sourceIsStringArray =
        Array.isArray(sourceTags) && sourceTags.every((value) => typeof value === 'string')
      if (sourceIsStringArray) {
        if (JSON.stringify(sourceTags) !== JSON.stringify(targetTags ?? [])) {
          mismatches.push(
            `\`${id}\`.tags: order/content differs from Strapi — source ${JSON.stringify(
              sourceTags,
            )} vs stored ${JSON.stringify(targetTags)}`,
          )
        } else {
          tagArraysOrdered += 1
        }
      } else if (targetTags !== undefined) {
        mismatches.push(
          `\`${id}\`.tags: source is not an array of strings yet a value was stored (${JSON.stringify(
            targetTags,
          )}).`,
        )
      }

      perDocCounts.push(`\`${id}\`: results=${targetResults.length}, tags=${targetTagArray.length}`)
    }

    if (strayStrapiIds > 0) {
      mismatches.push(
        `${strayStrapiIds} \`results\` item(s) still carry Strapi's \`id\` in the object body — \`_key\` should carry identity.`,
      )
    }
    if (nonStringTags > 0) {
      mismatches.push(
        `${nonStringTags} \`tags\` item(s) are not plain strings — Sanity does not key primitive array members.`,
      )
    }

    // --- previously migrated types must be untouched ----------------------------
    const [categories, authors, services, jobs, testimonials, faqItems] = await Promise.all([
      client.fetch<number>('count(*[_type == "category"])'),
      client.fetch<number>('count(*[_type == "author"])'),
      client.fetch<number>('count(*[_type == "service"])'),
      client.fetch<number>('count(*[_type == "job"])'),
      client.fetch<number>('count(*[_type == "testimonial"])'),
      client.fetch<number>('count(*[_type == "faqItem"])'),
    ])
    if (
      categories !== 4 ||
      authors !== 4 ||
      services !== 4 ||
      jobs !== 8 ||
      testimonials !== 8 ||
      faqItems !== 12
    ) {
      mismatches.push(
        `Previously migrated counts changed: category=${categories}, author=${authors}, service=${services}, job=${jobs}, testimonial=${testimonials}, faqItem=${faqItems} (expected 4/4/4/8/8/12).`,
      )
    }

    notes.push(`\`count(*[_type=="project"])\` = **${total}**.`)
    notes.push(
      `**\`service\` references all resolve (PLAN.md §6.2/§6.3):** \`count(*[_type=="project" && defined(service)])\` = **${withService}** (source: ${sourceWithService}); ${dangling.length} dangling, ${wrongTargetType.length} pointing at a non-\`service\` document. Resolution table: ${resolved
        .map(
          (r) =>
            `\`${r._id}\` → \`${r.ref ?? '—'}\`${
              r.targetId ? ` ✓ (${r.targetSlug ?? r.targetId})` : ' ✗ UNRESOLVED'
            }`,
        )
        .join('; ')}.`,
    )
    notes.push(`Per-document \`service\` round-trip vs Strapi relation id: ${refRoundTrip.join('; ')}.`)
    notes.push(
      `**\`featured: false\` is WRITTEN, not omitted (PLAN.md §5.6):** \`count(*[_type=="project" && defined(featured)])\` = **${withFeatured}**. Breakdown: \`featured == true\` = **${featuredTrue}** (source: ${sourceTrue}), \`featured == false\` = **${featuredFalse}** (source: ${sourceFalse}).`,
    )
    notes.push(
      `**\`seo\` unset on all documents — faithful:** \`count(*[_type=="project" && defined(seo)])\` = **${withSeo}**; every source row has \`seo: null\`, so the key is omitted rather than written as \`null\` or \`{}\`.`,
    )
    notes.push(
      `**Scalars byte-exact:** ${stringsCompared} non-empty value(s) across \`title\`/\`client\`/\`industry\`/\`year\`/\`summary\`/\`challenge\`/\`approach\`/\`solution\`/\`testimonialQuote\`/\`testimonialAuthor\`/\`testimonialRole\` compared **as strings** against a fresh Strapi read — ${
        nonAsciiChars === 0
          ? 'all characters are ASCII'
          : `${nonAsciiChars} non-ASCII character(s) present (${[...nonAsciiSamples].sort().join(', ')}) and all survived byte-identical`
      }. \`year\` stays a **string** (e.g. "2025"), never parsed to a number.`,
    )
    notes.push(
      `**\`testimonialQuote\`/\`testimonialAuthor\`/\`testimonialRole\` stay denormalised strings (PLAN.md §6.4)** — not converted into references to the \`testimonial\` documents.`,
    )
    notes.push(
      `**\`results\` \`_key\` + order:** ${resultItems} \`stat\` item(s) checked, ${strayStrapiIds} retaining Strapi's \`id\`; ${resultsArraysOrdered}/${entries.length} arrays matched source order element-for-element (Strapi component \`id\` → Sanity \`_key\`, plus value/label).`,
    )
    notes.push(
      `**\`tags\` are primitives (PLAN.md §5.3):** ${tagItems} item(s) checked, ${nonStringTags} non-string; ${tagArraysOrdered}/${entries.length} arrays matched source order element-for-element.`,
    )
    notes.push(`Per-document array counts: ${perDocCounts.join('; ')}.`)
    notes.push(
      `**Field guards:** ${
        fieldWarnings.length === 0
          ? 'never triggered — every source row carried a real boolean `featured` and a `tags` array of strings; nothing was coerced or skipped.'
          : `triggered ${fieldWarnings.length} time(s): ${fieldWarnings.join(' ')}`
      }`,
    )
    notes.push(`\`count(*[_type=="project" && _id in path("drafts.**")])\` = ${draftIds}.`)
    notes.push(
      `Previously migrated types re-checked and unchanged: \`category\` = ${categories}, \`author\` = ${authors}, \`service\` = ${services}, \`job\` = ${jobs}, \`testimonial\` = ${testimonials}, \`faqItem\` = ${faqItems}.`,
    )

    return { mismatches, notes }
  },
}

export default project
