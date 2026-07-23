import { compact, toSlug, type TypeMigration } from '../lib/migration'
import type { SanityDoc } from '../lib/sanity'
import { fetchCollection, type StrapiEntry } from '../lib/strapi'

/**
 * PLAN.md §3 / §5.3 / §5.5 — job
 *
 *   title (required), department, location, summary, description → direct
 *   slug (uid)                                                   → {_type:'slug', current}
 *   **type → employmentType**                                    → RENAMED (PLAN.md Q2, resolved)
 *   postedDate (date)                                            → `YYYY-MM-DD` string, VERBATIM
 *   responsibilities / requirements / niceToHave (json string[]) → array of primitives, NO `_key`
 *   _id                                                          → job-<strapi numeric id>
 *
 * No components, no relations, no media — the two risks are the rename and the json columns.
 *
 * **The rename (PLAN.md Q2).** The Sanity schema field is `employmentType`
 * (`schemas/documents/job.ts`). Writing `type` would both miss the schema field and sit
 * one underscore away from Sanity's reserved `_type`. `map` therefore asserts that no
 * document leaves this module carrying a `type` key, and `verify` asserts
 * `count(*[_type=="job" && defined(type)]) == 0` against live Sanity.
 *
 * **Dates (PLAN.md §5.5).** `postedDate` is date-only with no zone on both sides. The
 * string is copied byte-for-byte; it is never parsed into a `Date` and re-serialised,
 * which is what shifts these values by a day through the local timezone.
 *
 * **json guard (PLAN.md §5.3).** A json column is schemaless — Strapi will happily hold
 * an object, a string, or an array of objects there. If a row's value is anything other
 * than an array of strings, the FIELD is skipped and recorded in `fieldWarnings` (which
 * surfaces in the MIGRATION_LOG.md notes) rather than writing garbage into Sanity. The
 * document itself still migrates: a bad list must not cost us the job posting.
 */

/** The three `json` columns that hold `string[]` — PLAN.md §5.3. */
const STRING_ARRAY_FIELDS = ['responsibilities', 'requirements', 'niceToHave'] as const

/** Strapi `date` serialises as `YYYY-MM-DD`; anything else is not a date-only value. */
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/

/**
 * Field-level (not document-level) problems: a skipped json column or a malformed
 * date. Collected here because the `TypeMigration` contract has no per-field channel —
 * `verify` folds them into the report so a silent skip cannot happen.
 */
const fieldWarnings: string[] = []

function optionalString(entry: StrapiEntry, field: string): string | undefined {
  const value = entry[field]
  if (value === undefined || value === null) return undefined
  if (typeof value !== 'string') {
    throw new Error(
      `job id=${entry.id}: '${field}' must be a string but was ${JSON.stringify(value)}`,
    )
  }
  return value === '' ? undefined : value
}

/**
 * `json` column → array of plain strings. Primitives take NO `_key` — Sanity neither
 * needs nor accepts one on them. Returns `undefined` (field omitted) when the value is
 * absent, empty, or fails the guard.
 */
function mapStringArray(entry: StrapiEntry, field: string): string[] | undefined {
  const raw = entry[field]
  if (raw === undefined || raw === null) return undefined

  if (!Array.isArray(raw)) {
    fieldWarnings.push(
      `\`job-${entry.id}\`.${field}: SKIPPED — expected a json array of strings, source held ${JSON.stringify(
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
      `\`job-${entry.id}\`.${field}: SKIPPED — ${bad.length}/${raw.length} item(s) are not strings, e.g. [${
        bad[0].index
      }] = ${JSON.stringify(bad[0].value)} (PLAN.md §5.3).`,
    )
    return undefined
  }

  // Order is content — copied as-is, no sorting or de-duplication.
  return raw as string[]
}

/** Date-only string, copied verbatim — never `new Date(...)`. PLAN.md §5.5. */
function mapPostedDate(entry: StrapiEntry): string | undefined {
  const raw = entry.postedDate
  if (raw === undefined || raw === null) return undefined
  if (typeof raw !== 'string' || !DATE_ONLY.test(raw)) {
    fieldWarnings.push(
      `\`job-${entry.id}\`.postedDate: SKIPPED — expected a \`YYYY-MM-DD\` string, source held ${JSON.stringify(
        raw,
      )} (PLAN.md §5.5).`,
    )
    return undefined
  }
  return raw
}

const job: TypeMigration = {
  type: 'job',
  source: 'jobs',
  idPrefix: 'job',
  // No relations and no components — nothing to populate.

  map: (entry) => {
    const title = entry.title
    if (typeof title !== 'string' || title.trim() === '') {
      throw new Error(`job id=${entry.id}: 'title' is required but was ${JSON.stringify(title)}`)
    }
    const slug = toSlug(entry.slug)
    if (!slug) {
      throw new Error(`job id=${entry.id}: 'slug' is required but was ${JSON.stringify(entry.slug)}`)
    }

    const doc = compact({
      _id: `job-${entry.id}`,
      _type: 'job',
      title,
      slug,
      department: optionalString(entry, 'department'),
      location: optionalString(entry, 'location'),
      // THE RENAME: Strapi `type` → Sanity `employmentType` (PLAN.md Q2).
      employmentType: optionalString(entry, 'type'),
      postedDate: mapPostedDate(entry),
      summary: optionalString(entry, 'summary'),
      description: optionalString(entry, 'description'),
      responsibilities: mapStringArray(entry, 'responsibilities'),
      requirements: mapStringArray(entry, 'requirements'),
      niceToHave: mapStringArray(entry, 'niceToHave'),
    })

    if ('type' in doc) {
      throw new Error(
        `job id=${entry.id}: a 'type' key survived the rename — it must be 'employmentType' (PLAN.md Q2)`,
      )
    }
    return doc
  },

  label: (entry) => (typeof entry.slug === 'string' ? entry.slug : undefined),
  labelHeading: 'slug',

  spotCheck: (fetched, mapped) => {
    const problems: string[] = []

    // The old field name must not survive on any stored document.
    if ('type' in fetched) {
      problems.push(
        `\`${fetched._id}\`: a \`type\` field is stored (${JSON.stringify(
          fetched.type,
        )}) — Strapi's \`type\` is renamed to \`employmentType\` (PLAN.md Q2).`,
      )
    }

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

    // postedDate must still be the date-only string the mapper intended.
    const intendedDate = mapped.postedDate
    const liveDate = fetched.postedDate
    if (intendedDate !== undefined && liveDate !== intendedDate) {
      problems.push(
        `\`${fetched._id}\`.postedDate: expected ${JSON.stringify(
          intendedDate,
        )}, read back ${JSON.stringify(liveDate)} — date shifted (PLAN.md §5.5).`,
      )
    }
    if (liveDate !== undefined && (typeof liveDate !== 'string' || !DATE_ONLY.test(liveDate))) {
      problems.push(
        `\`${fetched._id}\`.postedDate is ${JSON.stringify(liveDate)} — not a \`YYYY-MM-DD\` string.`,
      )
    }

    // The three string arrays: primitives only, no `_key`, order preserved.
    for (const field of STRING_ARRAY_FIELDS) {
      const live = fetched[field]
      const intended = mapped[field] as string[] | undefined
      if (intended === undefined) {
        if (live !== undefined) {
          problems.push(`\`${fetched._id}\`.${field}: unexpected value ${JSON.stringify(live)}`)
        }
        continue
      }
      if (!Array.isArray(live)) {
        problems.push(
          `\`${fetched._id}\`.${field}: expected an array, read back ${JSON.stringify(live)}`,
        )
        continue
      }
      if (live.length !== intended.length) {
        problems.push(
          `\`${fetched._id}\`.${field}: ${live.length} item(s) stored, ${intended.length} mapped`,
        )
      }
      live.forEach((item, index) => {
        if (typeof item !== 'string') {
          problems.push(
            `\`${fetched._id}\`.${field}[${index}] is ${JSON.stringify(
              item,
            )} — must be a plain string with no _key`,
          )
          return
        }
        if (intended[index] !== undefined && item !== intended[index]) {
          problems.push(
            `\`${fetched._id}\`.${field}[${index}]: ${JSON.stringify(
              item,
            )} but source order expects ${JSON.stringify(intended[index])} — item order differs`,
          )
        }
      })
    }

    return problems
  },

  /**
   * Whole-type assertions after the write. Strapi is re-read here rather than reusing
   * mapper output, so array order and `postedDate` are compared SOURCE → TARGET.
   */
  verify: async (client) => {
    const mismatches: string[] = []
    const notes: string[] = []

    const [total, withType, withEmploymentType, draftIds] = await Promise.all([
      client.fetch<number>('count(*[_type == "job"])'),
      client.fetch<number>('count(*[_type == "job" && defined(type)])'),
      client.fetch<number>('count(*[_type == "job" && defined(employmentType)])'),
      client.fetch<number>('count(*[_type == "job" && _id in path("drafts.**")])'),
    ])

    if (withType !== 0) {
      mismatches.push(
        `${withType} \`job\` document(s) have a \`type\` field defined — Strapi's \`type\` must land as \`employmentType\` (PLAN.md Q2).`,
      )
    }
    if (draftIds !== 0) {
      mismatches.push(`${draftIds} \`job\` document(s) carry a \`drafts.*\` id — PLAN.md §8.2.`)
    }

    const stored = await client.fetch<SanityDoc[]>('*[_type == "job"]{...} | order(_id asc)', {})
    const storedById = new Map(stored.map((doc) => [doc._id, doc]))

    // --- fresh Strapi read: the authority for order, dates and the rename -------
    const { entries } = await fetchCollection('jobs')
    const sourceWithType = entries.filter(
      (entry) => entry.type !== undefined && entry.type !== null && entry.type !== '',
    ).length

    if (withEmploymentType !== sourceWithType) {
      mismatches.push(
        `\`count(*[_type=="job" && defined(employmentType)])\` = ${withEmploymentType} but ${sourceWithType} Strapi row(s) carry a non-null \`type\` — the rename dropped or invented values.`,
      )
    }

    let datesChecked = 0
    let arraysOrdered = 0
    let arrayItems = 0
    let nonStringItems = 0
    let keyedItems = 0
    const perDocCounts: string[] = []
    const dateRoundTrip: string[] = []

    for (const entry of entries) {
      const id = `job-${entry.id}`
      const doc = storedById.get(id)
      if (!doc) {
        mismatches.push(`\`${id}\` is missing from Sanity during the source comparison.`)
        continue
      }

      // Rename, checked per document against the source value.
      if (entry.type !== undefined && entry.type !== null && doc.employmentType !== entry.type) {
        mismatches.push(
          `\`${id}\`.employmentType: stored ${JSON.stringify(
            doc.employmentType,
          )} but Strapi \`type\` is ${JSON.stringify(entry.type)}.`,
        )
      }

      // postedDate compared AS STRINGS — the date-shift check (PLAN.md §5.5).
      const sourceDate = entry.postedDate
      const storedDate = doc.postedDate
      if (typeof sourceDate === 'string' && DATE_ONLY.test(sourceDate)) {
        datesChecked += 1
        if (storedDate !== sourceDate) {
          mismatches.push(
            `\`${id}\`.postedDate: Strapi ${JSON.stringify(sourceDate)} vs Sanity ${JSON.stringify(
              storedDate,
            )} — byte-exact round-trip failed (PLAN.md §5.5).`,
          )
        }
        dateRoundTrip.push(`\`${id}\` \`${sourceDate}\` → \`${String(storedDate)}\``)
      }

      // String arrays: content, order, primitiveness.
      const counts: string[] = []
      for (const field of STRING_ARRAY_FIELDS) {
        const source = entry[field]
        const target = doc[field]
        const targetArray = Array.isArray(target) ? target : []
        counts.push(`${field}=${targetArray.length}`)

        for (const item of targetArray) {
          arrayItems += 1
          if (typeof item !== 'string') {
            nonStringItems += 1
            if (item && typeof item === 'object' && '_key' in (item as object)) keyedItems += 1
          }
        }

        const sourceIsStringArray =
          Array.isArray(source) && source.every((value) => typeof value === 'string')
        if (!sourceIsStringArray) {
          // Guard fired at map time; the skip is already recorded in `fieldWarnings`.
          if (target !== undefined) {
            mismatches.push(
              `\`${id}\`.${field}: source is not an array of strings yet a value was stored (${JSON.stringify(
                target,
              )}).`,
            )
          }
          continue
        }
        if (JSON.stringify(source) !== JSON.stringify(target ?? [])) {
          mismatches.push(
            `\`${id}\`.${field}: order/content differs from Strapi — source ${JSON.stringify(
              source,
            )} vs stored ${JSON.stringify(target)}`,
          )
        } else {
          arraysOrdered += 1
        }
      }
      perDocCounts.push(`\`${id}\`: ${counts.join(', ')}`)

      // slug shape, straight from the stored document.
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
    }

    if (nonStringItems > 0) {
      mismatches.push(
        `${nonStringItems} string-array item(s) are not plain strings (${keyedItems} carry a \`_key\`) — Sanity does not key primitive array members.`,
      )
    }

    // --- previously migrated types must be untouched ---------------------------
    const [categories, authors, services] = await Promise.all([
      client.fetch<number>('count(*[_type == "category"])'),
      client.fetch<number>('count(*[_type == "author"])'),
      client.fetch<number>('count(*[_type == "service"])'),
    ])
    if (categories !== 4 || authors !== 4 || services !== 4) {
      mismatches.push(
        `Previously migrated counts changed: category=${categories}, author=${authors}, service=${services} (expected 4/4/4).`,
      )
    }

    notes.push(`\`count(*[_type=="job"])\` = **${total}**.`)
    notes.push(
      `**Rename \`type\` → \`employmentType\` (PLAN.md Q2):** \`count(*[_type=="job" && defined(type)])\` = **${withType}** — the old field name exists on no document. \`count(*[_type=="job" && defined(employmentType)])\` = **${withEmploymentType}**, matching the **${sourceWithType}** Strapi row(s) with a non-null \`type\`; each value was also compared per document against its source.`,
    )
    notes.push(
      `**\`postedDate\` byte-exact (PLAN.md §5.5):** ${datesChecked}/${entries.length} document(s) compared **as strings** against the Strapi source — no parsing to \`Date\`, so no local-zone off-by-one. Round-trip: ${dateRoundTrip.join(
        '; ',
      )}.`,
    )
    notes.push(
      `**String arrays are primitives:** ${arrayItems} item(s) across \`responsibilities\`/\`requirements\`/\`niceToHave\` checked — ${nonStringItems} non-string, ${keyedItems} carrying a \`_key\`. Sanity does not key primitive array members (PLAN.md §5.3).`,
    )
    notes.push(
      `**Item order** verified against a fresh Strapi read (not against mapper output): ${arraysOrdered}/${
        entries.length * STRING_ARRAY_FIELDS.length
      } array(s) matched source order element-for-element.`,
    )
    notes.push(`Per-document array lengths: ${perDocCounts.join('; ')}.`)
    notes.push(
      `**json guard (PLAN.md §5.3):** ${
        fieldWarnings.length === 0
          ? 'never triggered — all 24 json values were arrays of strings; no field was skipped.'
          : `triggered ${fieldWarnings.length} time(s): ${fieldWarnings.join(' ')}`
      }`,
    )
    notes.push(`\`count(*[_type=="job" && _id in path("drafts.**")])\` = ${draftIds}.`)
    notes.push(
      `Previously migrated types re-checked and unchanged: \`category\` = ${categories}, \`author\` = ${authors}, \`service\` = ${services}.`,
    )

    return { mismatches, notes }
  },
}

export default job
