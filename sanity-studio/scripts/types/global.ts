import { compact, type TypeMigration } from '../lib/migration'
import type { SanityDoc } from '../lib/sanity'
import { fetchSingle, type StrapiEntry } from '../lib/strapi'

/**
 * PLAN.md §1.1 / §3 — global (Strapi SINGLE type `global`)
 *
 *   siteName, tagline, email, phone, address        → direct strings
 *   linkedinUrl, twitterUrl, githubUrl              → direct strings (validated in-Studio)
 *   mapEmbedUrl (text)                              → direct string
 *   footerText  (text)                              → direct string
 *   _id                                             → the bare fixed string `"global"`
 *
 * **This is a SINGLE type (PLAN.md §1.1).** `/api/global` returns one OBJECT under `data`,
 * not an array — the runner fetches it via `fetchSingle` and maps the single object.
 *
 * **`_id` is the bare `"global"`, NOT `global-1` (PLAN.md §2.2 line 250 / §3).** A singleton
 * uses a fixed hardcoded id because nothing references it; the `${type}-${numericId}` convention
 * exists only so references resolve deterministically, and no document references `global`.
 * `fixedId: 'global'` makes the runner expect exactly that.
 *
 * **No components, relations, or media.** Every one of the ten target fields is a flat scalar
 * (`string` / `text` in Strapi, both plain strings). There is nothing to key, no reference to
 * resolve, and — verified against the source schema — NO image/media field to skip or inline.
 * So there are no `_key`s (PLAN.md §5.4 is N/A) and no Strapi URL is ever written.
 *
 * The mapper fails loudly on schema drift: any source attribute that is neither a known field
 * nor a Strapi bookkeeping key is unmapped, and would be dropped silently — so it throws.
 */

/** Every editorial field on `global`. All are plain strings; all round-trip byte-for-byte. */
const STRING_FIELDS = [
  'siteName',
  'tagline',
  'email',
  'phone',
  'address',
  'linkedinUrl',
  'twitterUrl',
  'githubUrl',
  'mapEmbedUrl',
  'footerText',
] as const

/** Strapi bookkeeping keys that are not content and are intentionally not migrated. */
const META_FIELDS = new Set(['id', 'documentId', 'createdAt', 'updatedAt', 'publishedAt', 'locale'])

function optionalString(entry: StrapiEntry, field: string): string | undefined {
  const value = entry[field]
  if (value === undefined || value === null) return undefined
  if (typeof value !== 'string') {
    throw new Error(`global id=${entry.id}: '${field}' must be a string but was ${JSON.stringify(value)}`)
  }
  // Empty string is not content; omitting it keeps `defined()` honest.
  return value === '' ? undefined : value
}

const global: TypeMigration = {
  type: 'global',
  // SINGLE type — Strapi exposes it at the SINGULAR endpoint `/api/global`, not `/api/globals`.
  source: 'global',
  single: true,
  idPrefix: 'global',
  // Fixed singleton id — the bare string, never `global-<numericId>` (PLAN.md §2.2 line 250).
  fixedId: 'global',
  // No relations and no components — nothing to populate.

  map: (entry) => {
    // Fail loudly on schema drift rather than dropping a field silently.
    const unknown = Object.keys(entry).filter(
      (k) => !META_FIELDS.has(k) && !STRING_FIELDS.includes(k as (typeof STRING_FIELDS)[number]),
    )
    if (unknown.length > 0) {
      throw new Error(
        `global id=${entry.id}: carries unmapped attribute(s) ${unknown.join(
          ', ',
        )} — the mapper would drop them`,
      )
    }

    const doc = compact({
      _id: 'global',
      _type: 'global',
      siteName: optionalString(entry, 'siteName'),
      tagline: optionalString(entry, 'tagline'),
      email: optionalString(entry, 'email'),
      phone: optionalString(entry, 'phone'),
      address: optionalString(entry, 'address'),
      linkedinUrl: optionalString(entry, 'linkedinUrl'),
      twitterUrl: optionalString(entry, 'twitterUrl'),
      githubUrl: optionalString(entry, 'githubUrl'),
      mapEmbedUrl: optionalString(entry, 'mapEmbedUrl'),
      footerText: optionalString(entry, 'footerText'),
    })

    // THE INVARIANT: the singleton id is the bare fixed string (PLAN.md §2.2 line 250 / §3).
    if (doc._id !== 'global') {
      throw new Error(
        `global id=${entry.id}: '_id' is ${JSON.stringify(doc._id)} — a singleton must use the bare fixed id "global"`,
      )
    }
    // Nothing may have become an object/reference — every field stays a plain string.
    for (const field of STRING_FIELDS) {
      const value = doc[field]
      if (value !== undefined && typeof value !== 'string') {
        throw new Error(
          `global id=${entry.id}: '${field}' must stay a plain string, got ${JSON.stringify(value)}`,
        )
      }
    }
    return doc
  },

  label: (entry) => (typeof entry.siteName === 'string' ? entry.siteName : undefined),
  labelHeading: 'siteName',

  spotCheck: (fetched, mapped) => {
    const problems: string[] = []

    if (fetched._id !== 'global') {
      problems.push(
        `\`${fetched._id}\`: singleton _id must be the bare "global", not \`${fetched._id}\` (PLAN.md §2.2 line 250).`,
      )
    }

    for (const field of STRING_FIELDS) {
      const value = fetched[field]
      if (value === undefined) continue
      if (typeof value !== 'string') {
        problems.push(`\`${fetched._id}\`.${field} is ${JSON.stringify(value)} — must be a plain string.`)
      } else if (mapped[field] !== undefined && value !== mapped[field]) {
        problems.push(
          `\`${fetched._id}\`.${field}: mapped ${JSON.stringify(mapped[field])}, read back ${JSON.stringify(value)}.`,
        )
      }
    }

    return problems
  },

  /**
   * Whole-type assertions after the write. Strapi is re-read here (fetchSingle) rather than
   * reusing mapper output, so every value is compared SOURCE → TARGET.
   */
  verify: async (client) => {
    const mismatches: string[] = []
    const notes: string[] = []

    const [total, withFixedId, draftIds] = await Promise.all([
      client.fetch<number>('count(*[_type == "global"])'),
      client.fetch<number>('count(*[_type == "global" && _id == "global"])'),
      client.fetch<number>('count(*[_type == "global" && _id in path("drafts.**")])'),
    ])

    if (total !== 1) {
      mismatches.push(`\`count(*[_type=="global"])\` = ${total} — expected exactly 1 singleton document.`)
    }
    if (withFixedId !== 1) {
      mismatches.push(
        `\`count(*[_type=="global" && _id=="global"])\` = ${withFixedId} — the singleton must use the bare fixed id "global" (PLAN.md §2.2 line 250).`,
      )
    }
    if (draftIds !== 0) {
      mismatches.push(`${draftIds} \`global\` document(s) carry a \`drafts.*\` id — PLAN.md §8.2.`)
    }

    // No `global-<numericId>` document may exist — the singleton id form is the bare string.
    const allIds = await client.fetch<string[]>('*[_type == "global"]._id')
    for (const id of allIds) {
      if (id !== 'global') {
        mismatches.push(
          `Unexpected \`global\` document \`${id}\` — a singleton uses the bare id "global", never \`global-<numericId>\` (PLAN.md §2.2 line 250).`,
        )
      }
    }

    // --- fresh Strapi read: the authority for every value -------------------------
    const source = await fetchSingle('global')
    if (!source) {
      mismatches.push('Strapi `/api/global` returned no document during verification.')
      return { mismatches, notes }
    }

    const doc = await client.fetch<SanityDoc | null>('*[_type == "global" && _id == "global"][0]')
    if (!doc) {
      mismatches.push('`global` document is not readable back from Sanity during verification.')
      return { mismatches, notes }
    }

    let stringsCompared = 0
    let nonAsciiChars = 0
    const nonAsciiSamples = new Set<string>()
    const fieldRoundTrip: string[] = []

    for (const field of STRING_FIELDS) {
      const sourceValue = source[field]
      const targetValue = doc[field]
      if (typeof sourceValue !== 'string' || sourceValue === '') {
        if (targetValue !== undefined) {
          mismatches.push(
            `\`global\`.${field}: Strapi holds ${JSON.stringify(sourceValue)} yet Sanity stored ${JSON.stringify(targetValue)}.`,
          )
        }
        continue
      }
      stringsCompared += 1
      for (const ch of sourceValue) {
        if (ch.codePointAt(0)! > 127) {
          nonAsciiChars += 1
          nonAsciiSamples.add(`U+${ch.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')}`)
        }
      }
      if (targetValue !== sourceValue) {
        mismatches.push(
          `\`global\`.${field}: Strapi ${JSON.stringify(sourceValue)} vs Sanity ${JSON.stringify(targetValue)} — byte-exact round-trip failed.`,
        )
      } else {
        fieldRoundTrip.push(field)
      }
    }

    // The stored document must carry no extra keys beyond `_id`/`_type` + populated fields.
    const systemKeys = new Set(['_id', '_type', '_rev', '_createdAt', '_updatedAt'])
    const strayKeys = Object.keys(doc).filter(
      (k) => !systemKeys.has(k) && !STRING_FIELDS.includes(k as (typeof STRING_FIELDS)[number]),
    )
    if (strayKeys.length > 0) {
      mismatches.push(`\`global\` stored unexpected key(s): ${strayKeys.join(', ')}.`)
    }

    // --- previously migrated types must be untouched ------------------------------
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

    notes.push(`\`count(*[_type=="global"])\` = **${total}**, all with the bare fixed \`_id == "global"\`.`)
    notes.push(
      `**Singleton \`_id\` (PLAN.md §2.2 line 250 / §3):** the document uses the bare string \`"global"\`, NOT \`global-1\` — nothing references a singleton, so the \`${'${type}'}-${'${numericId}'}\` convention does not apply. \`count(*[_type=="global" && _id=="global"])\` = **${withFixedId}**; no \`global-<numericId>\` document exists.`,
    )
    notes.push(
      `**No components, references, or media.** All ten fields are flat scalars — 0 component arrays (PLAN.md §5.4 \`_key\` handling N/A), 0 references to resolve, and 0 image/media fields (the source \`global\` schema has none), so no Strapi URL is inlined and nothing is skipped.`,
    )
    notes.push(
      `**Scalars byte-exact:** ${stringsCompared} non-empty value(s) (${fieldRoundTrip.join(', ')}) compared **as strings** against a fresh \`fetchSingle('/api/global')\` read — ${
        nonAsciiChars === 0
          ? 'all characters are ASCII, so nothing could be mangled by an encoding round-trip'
          : `${nonAsciiChars} non-ASCII character(s) present (${[...nonAsciiSamples].sort().join(', ')}) and all survived byte-identical`
      }.`,
    )
    notes.push(`\`count(*[_type=="global" && _id in path("drafts.**")])\` = ${draftIds}.`)
    notes.push(
      `Source endpoint is the SINGULAR \`/api/global\` (a Strapi single type), fetched with \`fetchSingle\` — its \`data\` is one object, not an array.`,
    )
    notes.push(
      `Previously migrated types re-checked and unchanged: \`category\` = ${categories}, \`author\` = ${authors}, \`service\` = ${services}, \`job\` = ${jobs}, \`testimonial\` = ${testimonials}, \`faqItem\` = ${faqItems}.`,
    )

    return { mismatches, notes }
  },
}

export default global
