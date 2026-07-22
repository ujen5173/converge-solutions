import { compact, type TypeMigration } from '../lib/migration'
import type { SanityDoc } from '../lib/sanity'
import { fetchCollection, type StrapiEntry } from '../lib/strapi'

/**
 * PLAN.md §3 / §5.6 / §6.4 — testimonial
 *
 *   quote (text, required)          → quote        direct
 *   authorName / authorRole         → same         direct STRINGS (PLAN.md §6.4)
 *   company                         → company      direct string
 *   featured (boolean, default false) → featured   direct boolean, `false` WRITTEN not omitted
 *   order (integer)                 → order        direct number
 *   _id                             → testimonial-<strapi numeric id>
 *
 * The flattest type in the migration: no components, no relations, no media, no slug,
 * no dates. Two things can still go wrong, and both are guarded here.
 *
 * **1. `featured: false` must be stored, not omitted (PLAN.md §5.6).** `compact` only
 * strips `undefined`, so a boolean `false` survives it — but that is an invariant worth
 * asserting rather than assuming, because a GROQ filter on `featured == true` behaves
 * differently against a missing field than against a stored `false` (and the Studio's
 * `initialValue` never runs for migrated documents). `map` therefore asserts the key is
 * present and boolean on every document it emits, and `verify` asserts
 * `count(*[_type=="testimonial" && defined(featured)])` equals the source count.
 *
 * **2. `authorName` / `authorRole` stay denormalised strings (PLAN.md §6.4).** They look
 * like they should point at the `author` documents migrated earlier. They must not.
 * Converting them is a content-model change, out of scope for a migration — so `map`
 * refuses to emit a reference-shaped value there, and `verify` asserts no `author` field
 * exists on any testimonial.
 */

/** Scalar fields that must round-trip byte-for-byte from Strapi. */
const STRING_FIELDS = ['quote', 'authorName', 'authorRole', 'company'] as const

/**
 * Field-level (not document-level) anomalies — e.g. a `featured` that arrived as
 * something other than a boolean. `verify` folds these into the MIGRATION_LOG.md notes
 * so a coercion can never happen silently.
 */
const fieldWarnings: string[] = []

function optionalString(entry: StrapiEntry, field: string): string | undefined {
  const value = entry[field]
  if (value === undefined || value === null) return undefined
  if (typeof value !== 'string') {
    throw new Error(
      `testimonial id=${entry.id}: '${field}' must be a string but was ${JSON.stringify(value)}`,
    )
  }
  // Empty string is not content; omitting it keeps `defined()` honest.
  return value === '' ? undefined : value
}

/**
 * `featured` → a real boolean, ALWAYS present (PLAN.md §5.6).
 *
 * Strapi declares `default: false`, so every row should carry a boolean. A null/absent
 * value is treated as that declared default rather than dropped, because omitting the
 * field would make `*[_type=="testimonial" && featured == true]` and
 * `*[... && featured != true]` disagree about the document.
 */
function mapFeatured(entry: StrapiEntry): boolean {
  const raw = entry.featured
  if (typeof raw === 'boolean') return raw
  if (raw === undefined || raw === null) {
    fieldWarnings.push(
      `\`testimonial-${entry.id}\`.featured: source held ${JSON.stringify(
        raw,
      )}; wrote the Strapi schema default \`false\` rather than omitting the field (PLAN.md §5.6).`,
    )
    return false
  }
  // Some SQL drivers surface booleans as 0/1. Coerce, but never silently.
  if (raw === 0 || raw === 1) {
    fieldWarnings.push(
      `\`testimonial-${entry.id}\`.featured: source held the integer ${raw}; coerced to \`${raw === 1}\` (PLAN.md §5.6).`,
    )
    return raw === 1
  }
  throw new Error(
    `testimonial id=${entry.id}: 'featured' must be a boolean but was ${JSON.stringify(raw)}`,
  )
}

/** `order` (integer) → Sanity `number`. Omitted when absent; never stored as a string. */
function mapOrder(entry: StrapiEntry): number | undefined {
  const raw = entry.order
  if (raw === undefined || raw === null) return undefined
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw
  if (typeof raw === 'string' && raw.trim() !== '' && Number.isFinite(Number(raw))) {
    fieldWarnings.push(
      `\`testimonial-${entry.id}\`.order: source held the string ${JSON.stringify(
        raw,
      )}; coerced to the number ${Number(raw)} (PLAN.md §5.6 — integers become Sanity numbers).`,
    )
    return Number(raw)
  }
  throw new Error(
    `testimonial id=${entry.id}: 'order' must be a number but was ${JSON.stringify(raw)}`,
  )
}

const testimonial: TypeMigration = {
  type: 'testimonial',
  source: 'testimonials',
  idPrefix: 'testimonial',
  // No relations and no components — nothing to populate.

  map: (entry) => {
    const quote = entry.quote
    if (typeof quote !== 'string' || quote.trim() === '') {
      throw new Error(
        `testimonial id=${entry.id}: 'quote' is required but was ${JSON.stringify(quote)}`,
      )
    }

    const doc = compact({
      _id: `testimonial-${entry.id}`,
      _type: 'testimonial',
      quote,
      // Flat strings — deliberately NOT references to `author` (PLAN.md §6.4).
      authorName: optionalString(entry, 'authorName'),
      authorRole: optionalString(entry, 'authorRole'),
      company: optionalString(entry, 'company'),
      featured: mapFeatured(entry),
      order: mapOrder(entry),
    })

    // THE INVARIANT: `compact` strips only `undefined`, so `false` must have survived.
    if (typeof doc.featured !== 'boolean') {
      throw new Error(
        `testimonial id=${entry.id}: 'featured' left the mapper as ${JSON.stringify(
          doc.featured,
        )} — it must be an explicit boolean, never omitted (PLAN.md §5.6)`,
      )
    }
    // And nothing here may have turned into a reference (PLAN.md §6.4).
    for (const field of ['authorName', 'authorRole', 'company'] as const) {
      const value = doc[field]
      if (value !== undefined && typeof value !== 'string') {
        throw new Error(
          `testimonial id=${entry.id}: '${field}' must stay a plain string, got ${JSON.stringify(
            value,
          )} (PLAN.md §6.4)`,
        )
      }
    }
    return doc
  },

  label: (entry) => {
    const name = typeof entry.authorName === 'string' ? entry.authorName : ''
    const company = typeof entry.company === 'string' ? entry.company : ''
    if (name && company) return `${name} — ${company}`
    return name || company || undefined
  },
  labelHeading: 'authorName — company',

  spotCheck: (fetched, mapped) => {
    const problems: string[] = []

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

    // `order` must be a number, not a string.
    if (mapped.order !== undefined) {
      if (typeof fetched.order !== 'number') {
        problems.push(
          `\`${fetched._id}\`.order is ${JSON.stringify(fetched.order)} — expected a number.`,
        )
      } else if (fetched.order !== mapped.order) {
        problems.push(
          `\`${fetched._id}\`.order: mapped ${mapped.order}, read back ${fetched.order}.`,
        )
      }
    } else if (fetched.order !== undefined) {
      problems.push(`\`${fetched._id}\`.order: unexpected value ${JSON.stringify(fetched.order)}.`)
    }

    // Strings stayed strings — no accidental reference objects (PLAN.md §6.4).
    for (const field of STRING_FIELDS) {
      const value = fetched[field]
      if (value === undefined) continue
      if (typeof value !== 'string') {
        problems.push(
          `\`${fetched._id}\`.${field} is ${JSON.stringify(
            value,
          )} — must stay a plain string (PLAN.md §6.4).`,
        )
      }
    }
    if ('author' in fetched) {
      problems.push(
        `\`${fetched._id}\`: an \`author\` field is stored (${JSON.stringify(
          fetched.author,
        )}) — testimonials keep denormalised strings, not a reference (PLAN.md §6.4).`,
      )
    }

    return problems
  },

  /**
   * Whole-type assertions after the write. Strapi is re-read here rather than reusing
   * mapper output, so every value is compared SOURCE → TARGET.
   */
  verify: async (client) => {
    const mismatches: string[] = []
    const notes: string[] = []

    const [total, withFeatured, featuredTrue, featuredFalse, withAuthorRef, draftIds] =
      await Promise.all([
        client.fetch<number>('count(*[_type == "testimonial"])'),
        client.fetch<number>('count(*[_type == "testimonial" && defined(featured)])'),
        client.fetch<number>('count(*[_type == "testimonial" && featured == true])'),
        client.fetch<number>('count(*[_type == "testimonial" && featured == false])'),
        client.fetch<number>('count(*[_type == "testimonial" && defined(author)])'),
        client.fetch<number>('count(*[_type == "testimonial" && _id in path("drafts.**")])'),
      ])

    const stored = await client.fetch<SanityDoc[]>('*[_type == "testimonial"]{...}', {})
    const storedById = new Map(stored.map((doc) => [doc._id, doc]))

    // --- fresh Strapi read: the authority for every value ------------------------
    const { entries } = await fetchCollection('testimonials')
    const sourceTrue = entries.filter((entry) => entry.featured === true).length
    const sourceFalse = entries.filter(
      (entry) => entry.featured === false || entry.featured === undefined || entry.featured === null,
    ).length

    if (withFeatured !== entries.length) {
      mismatches.push(
        `\`count(*[_type=="testimonial" && defined(featured)])\` = ${withFeatured} but ${entries.length} source row(s) exist — \`featured: false\` was dropped instead of written (PLAN.md §5.6).`,
      )
    }
    if (featuredTrue !== sourceTrue) {
      mismatches.push(
        `\`count(*[_type=="testimonial" && featured == true])\` = ${featuredTrue} but ${sourceTrue} Strapi row(s) have \`featured: true\`.`,
      )
    }
    if (featuredFalse !== sourceFalse) {
      mismatches.push(
        `\`count(*[_type=="testimonial" && featured == false])\` = ${featuredFalse} but ${sourceFalse} Strapi row(s) have \`featured: false\`.`,
      )
    }
    if (withAuthorRef !== 0) {
      mismatches.push(
        `${withAuthorRef} \`testimonial\` document(s) carry an \`author\` field — \`authorName\`/\`authorRole\` stay denormalised strings (PLAN.md §6.4).`,
      )
    }
    if (draftIds !== 0) {
      mismatches.push(
        `${draftIds} \`testimonial\` document(s) carry a \`drafts.*\` id — PLAN.md §8.2.`,
      )
    }

    let stringsCompared = 0
    let nonAsciiChars = 0
    const nonAsciiSamples = new Set<string>()
    let ordersCompared = 0
    const featuredRoundTrip: string[] = []
    const orderRoundTrip: string[] = []

    for (const entry of entries) {
      const id = `testimonial-${entry.id}`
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
            nonAsciiSamples.add(
              `U+${ch.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')}`,
            )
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

      // `featured`: presence, type and value, straight from the source row.
      const sourceFeatured = entry.featured === true
      if (!('featured' in doc)) {
        mismatches.push(
          `\`${id}\`.featured is absent from the stored document — \`false\` must be written, not omitted (PLAN.md §5.6).`,
        )
      } else if (typeof doc.featured !== 'boolean') {
        mismatches.push(`\`${id}\`.featured is ${JSON.stringify(doc.featured)} — not a boolean.`)
      } else if (doc.featured !== sourceFeatured) {
        mismatches.push(
          `\`${id}\`.featured: Strapi ${JSON.stringify(entry.featured)} vs Sanity ${String(
            doc.featured,
          )}.`,
        )
      }
      featuredRoundTrip.push(`\`${id}\` \`${JSON.stringify(entry.featured)}\` → \`${String(doc.featured)}\``)

      // `order`: a number on both sides, same value.
      const sourceOrder = entry.order
      if (typeof sourceOrder === 'number') {
        ordersCompared += 1
        if (typeof doc.order !== 'number') {
          mismatches.push(
            `\`${id}\`.order is ${JSON.stringify(doc.order)} — expected a number, Strapi holds ${sourceOrder}.`,
          )
        } else if (doc.order !== sourceOrder) {
          mismatches.push(`\`${id}\`.order: Strapi ${sourceOrder} vs Sanity ${doc.order}.`)
        }
        orderRoundTrip.push(`\`${id}\`=${String(doc.order)}`)
      } else if (doc.order !== undefined) {
        mismatches.push(
          `\`${id}\`.order: Strapi holds ${JSON.stringify(sourceOrder)} yet Sanity stored ${JSON.stringify(doc.order)}.`,
        )
      }
    }

    // --- previously migrated types must be untouched ------------------------------
    const [categories, authors, services, jobs] = await Promise.all([
      client.fetch<number>('count(*[_type == "category"])'),
      client.fetch<number>('count(*[_type == "author"])'),
      client.fetch<number>('count(*[_type == "service"])'),
      client.fetch<number>('count(*[_type == "job"])'),
    ])
    if (categories !== 4 || authors !== 4 || services !== 4 || jobs !== 8) {
      mismatches.push(
        `Previously migrated counts changed: category=${categories}, author=${authors}, service=${services}, job=${jobs} (expected 4/4/4/8).`,
      )
    }

    notes.push(`\`count(*[_type=="testimonial"])\` = **${total}**.`)
    notes.push(
      `**\`featured: false\` is WRITTEN, not omitted (PLAN.md §5.6):** \`count(*[_type=="testimonial" && defined(featured)])\` = **${withFeatured}** — every document stores the field. Breakdown: \`featured == true\` = **${featuredTrue}** (source: ${sourceTrue}), \`featured == false\` = **${featuredFalse}** (source: ${sourceFalse}). GROQ filters on \`featured == true\` therefore see a real boolean on all ${total} document(s).`,
    )
    notes.push(`Per-document \`featured\` round-trip: ${featuredRoundTrip.join('; ')}.`)
    notes.push(
      `**Scalars byte-exact:** ${stringsCompared} non-empty \`quote\`/\`authorName\`/\`authorRole\`/\`company\` value(s) compared **as strings** against a fresh Strapi read — ${
        nonAsciiChars === 0
          ? 'all characters are ASCII (no curly apostrophes or em-dashes in the source), so nothing could be mangled by an encoding round-trip'
          : `${nonAsciiChars} non-ASCII character(s) present (${[...nonAsciiSamples].sort().join(', ')}) and all survived byte-identical`
      }.`,
    )
    notes.push(
      `**\`order\` is a number:** ${ordersCompared}/${entries.length} value(s) compared, each \`typeof === 'number'\` in Sanity and equal to the Strapi integer — ${orderRoundTrip.join(', ')}.`,
    )
    notes.push(
      `**\`authorName\`/\`authorRole\` stay denormalised strings (PLAN.md §6.4):** \`count(*[_type=="testimonial" && defined(author)])\` = **${withAuthorRef}** — no testimonial was "improved" into a reference to the \`author\` documents.`,
    )
    notes.push(
      `**Field guards:** ${
        fieldWarnings.length === 0
          ? 'never triggered — every source row carried a real boolean `featured` and an integer `order`; nothing was coerced or defaulted.'
          : `triggered ${fieldWarnings.length} time(s): ${fieldWarnings.join(' ')}`
      }`,
    )
    notes.push(`\`count(*[_type=="testimonial" && _id in path("drafts.**")])\` = ${draftIds}.`)
    notes.push(
      `Previously migrated types re-checked and unchanged: \`category\` = ${categories}, \`author\` = ${authors}, \`service\` = ${services}, \`job\` = ${jobs}.`,
    )

    return { mismatches, notes }
  },
}

export default testimonial
