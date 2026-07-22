import { compact, type TypeMigration } from '../lib/migration'
import type { SanityDoc } from '../lib/sanity'
import { fetchCollection, type StrapiEntry } from '../lib/strapi'

/**
 * PLAN.md §3 / §6.4 — faqItem
 *
 *   question (string, required) → question   direct
 *   answer   (text)             → answer     direct
 *   category (string)           → category   direct PLAIN STRING (PLAN.md §6.4)
 *   order    (integer)          → order      direct number
 *   _id                         → faqItem-<strapi numeric id>
 *
 * Two things deserve care here, and both are guarded.
 *
 * **1. Strapi `/api/faq-items` vs Sanity `_type: 'faqItem'`.** The endpoint is kebab-case
 * plural, the Sanity type is camelCase singular. They are spelled differently on purpose;
 * `source` and `type` below must not be "harmonised".
 *
 * **2. `category` stays a free-text label (PLAN.md §6.4).** A `category` DOCUMENT type was
 * migrated earlier (4 docs), so this field looks like it wants to be a reference to it. It
 * must not become one — that is a content-model change, out of scope for a migration. The
 * mapper refuses to emit anything but a string, and `verify` asserts that no stored document
 * has `category._ref` / `category._type`.
 *
 * The source has 12 rows — the first type large enough to span pages under a small
 * `pageSize`. `fetchCollection` paginates, but `verify` re-reads the collection with
 * `pageSize: 5` (forcing 3 pages) and asserts the multi-page id set is identical to the
 * single-page one, so "stopped at page 1" cannot pass silently.
 */

/** Scalars that must round-trip byte-for-byte from Strapi. */
const STRING_FIELDS = ['question', 'answer', 'category'] as const

/** Field-level coercions, folded into the MIGRATION_LOG.md notes so none happens silently. */
const fieldWarnings: string[] = []

function optionalString(entry: StrapiEntry, field: string): string | undefined {
  const value = entry[field]
  if (value === undefined || value === null) return undefined
  if (typeof value !== 'string') {
    throw new Error(
      `faqItem id=${entry.id}: '${field}' must be a plain string but was ${JSON.stringify(
        value,
      )} (PLAN.md §6.4 — never a reference)`,
    )
  }
  // Empty string is not content; omitting it keeps `defined()` honest.
  return value === '' ? undefined : value
}

/** `order` (integer) → Sanity `number`. Omitted when absent; never stored as a string. */
function mapOrder(entry: StrapiEntry): number | undefined {
  const raw = entry.order
  if (raw === undefined || raw === null) return undefined
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw
  if (typeof raw === 'string' && raw.trim() !== '' && Number.isFinite(Number(raw))) {
    fieldWarnings.push(
      `\`faqItem-${entry.id}\`.order: source held the string ${JSON.stringify(
        raw,
      )}; coerced to the number ${Number(raw)} (PLAN.md §3 — integers become Sanity numbers).`,
    )
    return Number(raw)
  }
  throw new Error(`faqItem id=${entry.id}: 'order' must be a number but was ${JSON.stringify(raw)}`)
}

function truncate(value: string, max = 50): string {
  return value.length <= max ? value : `${value.slice(0, max)}…`
}

const faqItem: TypeMigration = {
  type: 'faqItem',
  // Kebab-case plural Strapi endpoint — NOT 'faqItems'.
  source: 'faq-items',
  idPrefix: 'faqItem',
  // No relations and no components — nothing to populate.

  map: (entry) => {
    const question = entry.question
    if (typeof question !== 'string' || question.trim() === '') {
      throw new Error(
        `faqItem id=${entry.id}: 'question' is required but was ${JSON.stringify(question)}`,
      )
    }

    const doc = compact({
      _id: `faqItem-${entry.id}`,
      _type: 'faqItem',
      question,
      answer: optionalString(entry, 'answer'),
      // Free-text grouping label — deliberately NOT a reference to the `category`
      // document type (PLAN.md §6.4).
      category: optionalString(entry, 'category'),
      order: mapOrder(entry),
    })

    // THE INVARIANT: nothing here may have turned into a reference (PLAN.md §6.4).
    for (const field of STRING_FIELDS) {
      const value = doc[field]
      if (value !== undefined && typeof value !== 'string') {
        throw new Error(
          `faqItem id=${entry.id}: '${field}' must stay a plain string, got ${JSON.stringify(
            value,
          )} (PLAN.md §6.4)`,
        )
      }
    }
    return doc
  },

  label: (entry) => (typeof entry.question === 'string' ? truncate(entry.question) : undefined),
  labelHeading: 'question (truncated)',

  spotCheck: (fetched, mapped) => {
    const problems: string[] = []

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

    // The specific failure mode this type is exposed to: `category` as a reference.
    const category = fetched.category
    if (category !== null && typeof category === 'object') {
      problems.push(
        `\`${fetched._id}\`.category is an object (${JSON.stringify(
          category,
        )}) — it is a free-text label, never a reference to the \`category\` document type (PLAN.md §6.4).`,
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

    return problems
  },

  /**
   * Whole-type assertions after the write. Strapi is re-read here (twice — once per page
   * size) rather than reusing mapper output, so every value is compared SOURCE → TARGET.
   */
  verify: async (client) => {
    const mismatches: string[] = []
    const notes: string[] = []

    const [total, withCategoryRef, withCategory, withOrder, draftIds] = await Promise.all([
      client.fetch<number>('count(*[_type == "faqItem"])'),
      client.fetch<number>('count(*[_type == "faqItem" && defined(category._ref)])'),
      client.fetch<number>('count(*[_type == "faqItem" && defined(category)])'),
      client.fetch<number>('count(*[_type == "faqItem" && defined(order)])'),
      client.fetch<number>('count(*[_type == "faqItem" && _id in path("drafts.**")])'),
    ])

    const stored = await client.fetch<SanityDoc[]>('*[_type == "faqItem"]{...}', {})
    const storedById = new Map(stored.map((doc) => [doc._id, doc]))

    // --- fresh Strapi read: the authority for every value -------------------------
    const single = await fetchCollection('faq-items')
    const entries = single.entries

    // --- pagination proof: same collection, forced across 3 pages ------------------
    const paged = await fetchCollection('faq-items', { pageSize: 5 })
    const singleIds = [...entries.map((e) => e.id)].sort((a, b) => a - b)
    const pagedIds = [...paged.entries.map((e) => e.id)].sort((a, b) => a - b)

    if (entries.length !== single.reportedTotal) {
      mismatches.push(
        `Strapi \`/api/faq-items\` returned ${entries.length} item(s) but reported \`meta.pagination.total\` = ${single.reportedTotal}.`,
      )
    }
    if (paged.entries.length !== paged.reportedTotal) {
      mismatches.push(
        `Strapi \`/api/faq-items?pagination[pageSize]=5\` returned ${paged.entries.length} item(s) over ${paged.pagesFetched} page(s) but reported \`meta.pagination.total\` = ${paged.reportedTotal} — pagination stopped early.`,
      )
    }
    if (JSON.stringify(singleIds) !== JSON.stringify(pagedIds)) {
      mismatches.push(
        `Paged read (pageSize 5) yielded ids [${pagedIds.join(', ')}] but the single-page read yielded [${singleIds.join(', ')}].`,
      )
    }
    if (paged.pagesFetched < 2) {
      mismatches.push(
        `The pageSize-5 control read fetched only ${paged.pagesFetched} page — it did not actually exercise pagination.`,
      )
    }

    if (total !== entries.length) {
      mismatches.push(
        `\`count(*[_type=="faqItem"])\` = ${total} but ${entries.length} source row(s) exist.`,
      )
    }
    if (withCategoryRef !== 0) {
      mismatches.push(
        `${withCategoryRef} \`faqItem\` document(s) store \`category\` as a reference (\`category._ref\` is defined) — it must stay a free-text label (PLAN.md §6.4).`,
      )
    }
    if (draftIds !== 0) {
      mismatches.push(`${draftIds} \`faqItem\` document(s) carry a \`drafts.*\` id — PLAN.md §8.2.`)
    }

    let stringsCompared = 0
    let nonAsciiChars = 0
    const nonAsciiSamples = new Set<string>()
    let ordersCompared = 0
    const orderRoundTrip: string[] = []
    const categoryCounts = new Map<string, number>()
    const sourceCategoryCounts = new Map<string, number>()

    for (const entry of entries) {
      const id = `faqItem-${entry.id}`
      const doc = storedById.get(id)
      if (!doc) {
        mismatches.push(`\`${id}\` is missing from Sanity during the source comparison.`)
        continue
      }

      if (typeof entry.category === 'string' && entry.category !== '') {
        sourceCategoryCounts.set(
          entry.category,
          (sourceCategoryCounts.get(entry.category) ?? 0) + 1,
        )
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

      // `category`: a plain string on the STORED document, never an object/reference.
      const storedCategory = doc.category
      if (storedCategory !== undefined) {
        if (typeof storedCategory !== 'string') {
          mismatches.push(
            `\`${id}\`.category is ${JSON.stringify(
              storedCategory,
            )} — it must be a plain string, not an object or reference (PLAN.md §6.4).`,
          )
        } else {
          categoryCounts.set(storedCategory, (categoryCounts.get(storedCategory) ?? 0) + 1)
        }
      }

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

    // Distinct labels must match the source set exactly — nothing invented or collapsed.
    const targetLabels = [...categoryCounts.keys()].sort()
    const sourceLabels = [...sourceCategoryCounts.keys()].sort()
    if (JSON.stringify(targetLabels) !== JSON.stringify(sourceLabels)) {
      mismatches.push(
        `Distinct \`category\` labels differ: Sanity [${targetLabels.join(
          ', ',
        )}] vs Strapi [${sourceLabels.join(', ')}].`,
      )
    }

    // --- previously migrated types must be untouched -------------------------------
    const [categories, authors, services, jobs, testimonials] = await Promise.all([
      client.fetch<number>('count(*[_type == "category"])'),
      client.fetch<number>('count(*[_type == "author"])'),
      client.fetch<number>('count(*[_type == "service"])'),
      client.fetch<number>('count(*[_type == "job"])'),
      client.fetch<number>('count(*[_type == "testimonial"])'),
    ])
    if (
      categories !== 4 ||
      authors !== 4 ||
      services !== 4 ||
      jobs !== 8 ||
      testimonials !== 8
    ) {
      mismatches.push(
        `Previously migrated counts changed: category=${categories}, author=${authors}, service=${services}, job=${jobs}, testimonial=${testimonials} (expected 4/4/4/8/8).`,
      )
    }

    notes.push(`\`count(*[_type=="faqItem"])\` = **${total}**.`)
    notes.push(
      `**Pagination (12 rows, the first multi-page type):** the migrating read returned **${entries.length}** item(s) and Strapi reported \`meta.pagination.total\` = **${single.reportedTotal}** — equal, so nothing was left behind. Independently re-read with \`pagination[pageSize]=5\`, which forced **${paged.pagesFetched}** page(s) and returned **${paged.entries.length}** item(s) with an identical id set \`[${pagedIds.join(', ')}]\`. Page 1 alone would have yielded 5.`,
    )
    notes.push(
      `**\`category\` stayed a PLAIN STRING, not a reference (PLAN.md §6.4):** \`count(*[_type=="faqItem" && defined(category._ref)])\` = **${withCategoryRef}**, and all ${withCategory} stored \`category\` value(s) are \`typeof === 'string'\`. The \`category\` DOCUMENT type (4 docs) is unrelated to this free-text label and was not linked to.`,
    )
    notes.push(
      `**Distinct \`category\` labels** (${targetLabels.length}): ${targetLabels
        .map((label) => `\`${label}\` (${categoryCounts.get(label)})`)
        .join(', ')} — identical to the distinct set in Strapi.`,
    )
    notes.push(
      `**Scalars byte-exact:** ${stringsCompared} non-empty \`question\`/\`answer\`/\`category\` value(s) compared **as strings** against a fresh Strapi read — ${
        nonAsciiChars === 0
          ? 'all characters are ASCII, so nothing could be mangled by an encoding round-trip'
          : `${nonAsciiChars} non-ASCII character(s) present (${[...nonAsciiSamples]
              .sort()
              .join(', ')}) and all survived byte-identical`
      }.`,
    )
    notes.push(
      `**\`order\` is a number:** ${ordersCompared}/${entries.length} value(s) compared, each \`typeof === 'number'\` in Sanity and equal to the Strapi integer — ${orderRoundTrip.join(', ')}. \`count(*[_type=="faqItem" && defined(order)])\` = ${withOrder}.`,
    )
    notes.push(
      `**Field guards:** ${
        fieldWarnings.length === 0
          ? 'never triggered — every source row carried string `question`/`answer`/`category` values and an integer `order`; nothing was coerced.'
          : `triggered ${fieldWarnings.length} time(s): ${fieldWarnings.join(' ')}`
      }`,
    )
    notes.push(`\`count(*[_type=="faqItem" && _id in path("drafts.**")])\` = ${draftIds}.`)
    notes.push(
      `Source endpoint is \`/api/faq-items\` (kebab-case plural); the Sanity \`_type\` is \`faqItem\` (camelCase) — different spellings, deliberately.`,
    )
    notes.push(
      `Previously migrated types re-checked and unchanged: \`category\` = ${categories}, \`author\` = ${authors}, \`service\` = ${services}, \`job\` = ${jobs}, \`testimonial\` = ${testimonials}.`,
    )

    return { mismatches, notes }
  },
}

export default faqItem
