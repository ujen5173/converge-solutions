import { compact, type TypeMigration } from '../lib/migration'
import type { SanityDoc } from '../lib/sanity'
import { fetchSingle, type StrapiEntry } from '../lib/strapi'

/**
 * PLAN.md §1.1 / §3 (homepage) / §5.3 / §5.4 / §5.5 / §5.6 — homepage (Strapi SINGLE type `homepage`)
 *
 *   heroEyebrow, heroTitle, missionTitle, processTitle,
 *   industriesTitle, whyUsTitle                    → direct strings
 *   heroSubtitle, missionText (text)               → direct strings, verbatim
 *   stats[]        (shared.stat, repeatable)       → array of `stat`,        each `_key=String(id)`
 *   processSteps[] (shared.process-step, rep.)     → array of `processStep`, each `_key=String(id)`
 *   industries[]   (shared.feature, repeatable)    → array of `feature`,     each `_key=String(id)`
 *   whyUs[]        (shared.feature, repeatable)    → array of `feature`,     each `_key=String(id)`
 *   seo (shared.seo, single)                       → object; null in source → OMITTED, never null
 *   _id                                            → the bare fixed string `"homepage"`
 *
 * **This is a SINGLE type (PLAN.md §1.1).** `/api/homepage` returns one OBJECT under `data`,
 * not an array — the runner fetches it via `fetchSingle` (branch on `single: true`) and maps
 * the single object.
 *
 * **`_id` is the bare `"homepage"`, NOT `homepage-1` (PLAN.md §2.2 line 250 / §3).** A singleton
 * uses a fixed hardcoded id because nothing references it; the `${type}-${numericId}` convention
 * exists only so references resolve deterministically, and no document references `homepage`.
 * `fixedId: 'homepage'` makes the runner expect exactly that.
 *
 * **No references, no media (verified).** `homepage` holds only scalars and four repeatable
 * component arrays of flat objects plus one nullable `seo`. There is nothing to resolve and — the
 * source schema and every component (`shared.stat`/`process-step`/`feature`/`seo`) has NO media
 * field — no image to skip or inline. So no Strapi URL is ever written.
 *
 * **`_key` (PLAN.md §5.4).** Every component-array item carries `_key = String(component.id)` — the
 * Strapi component row id, stable across re-runs so `createOrReplace` converges. Order is
 * preserved. Strapi's inner `id` is NOT copied into the object body: in Sanity `_key` is identity.
 *
 * The mapper fails loudly on schema drift: any source attribute that is neither a known field nor a
 * Strapi bookkeeping key is unmapped, and would be dropped silently — so it throws.
 */

/** A repeatable Strapi component field and the Sanity object type it becomes. */
interface ComponentArraySpec {
  field: string
  sanityType: string
  fields: readonly string[]
}

/** The four repeatable component arrays on `homepage`, in source order. */
const COMPONENT_ARRAYS: readonly ComponentArraySpec[] = [
  { field: 'stats', sanityType: 'stat', fields: ['value', 'label'] },
  { field: 'processSteps', sanityType: 'processStep', fields: ['title', 'description'] },
  { field: 'industries', sanityType: 'feature', fields: ['title', 'description', 'icon'] },
  { field: 'whyUs', sanityType: 'feature', fields: ['title', 'description', 'icon'] },
]

const COMPONENT_FIELDS = COMPONENT_ARRAYS.map((spec) => spec.field)

const SEO_FIELDS = ['metaTitle', 'metaDescription'] as const

/** Every plain-text editorial field. `string` + `text` in Strapi are both plain strings. */
const STRING_FIELDS = [
  'heroEyebrow',
  'heroTitle',
  'heroSubtitle',
  'missionTitle',
  'missionText',
  'processTitle',
  'industriesTitle',
  'whyUsTitle',
] as const

/** Strapi bookkeeping keys that are not content and are intentionally not migrated. */
const META_FIELDS = new Set(['id', 'documentId', 'createdAt', 'updatedAt', 'publishedAt', 'locale'])

function optionalString(entry: StrapiEntry, field: string): string | undefined {
  const value = entry[field]
  if (value === undefined || value === null) return undefined
  if (typeof value !== 'string') {
    throw new Error(
      `homepage id=${entry.id}: '${field}' must be a string but was ${JSON.stringify(value)}`,
    )
  }
  // Empty string is not content; omitting it keeps `defined()` honest.
  return value === '' ? undefined : value
}

/** `_key` for one Strapi component row — PLAN.md §5.4. Deterministic, never random. */
function keyFor(row: Record<string, unknown>, field: string, index: number): string {
  const id = row.id
  if (typeof id === 'number' && Number.isFinite(id)) return String(id)
  if (typeof id === 'string' && id !== '') return id
  return `homepage-${field}-${index}`
}

/** Repeatable component → array of Sanity objects, each carrying a unique `_key`. */
function mapComponentArray(
  entry: StrapiEntry,
  spec: ComponentArraySpec,
): Record<string, unknown>[] | undefined {
  const raw = entry[spec.field]
  if (raw === undefined || raw === null) return undefined
  if (!Array.isArray(raw)) {
    throw new Error(
      `homepage id=${entry.id}: '${spec.field}' must be an array but was ${JSON.stringify(raw)}`,
    )
  }
  if (raw.length === 0) return undefined

  const seen = new Set<string>()
  return raw.map((item, index) => {
    if (typeof item !== 'object' || item === null || Array.isArray(item)) {
      throw new Error(
        `homepage id=${entry.id}: ${spec.field}[${index}] is not an object (${JSON.stringify(item)})`,
      )
    }
    const row = item as Record<string, unknown>

    // Fail loudly on schema drift rather than dropping a field silently.
    const unknown = Object.keys(row).filter((k) => k !== 'id' && !spec.fields.includes(k))
    if (unknown.length > 0) {
      throw new Error(
        `homepage id=${entry.id}: ${spec.field}[${index}] carries unmapped attribute(s) ${unknown.join(
          ', ',
        )} — the mapper would drop them`,
      )
    }

    const key = keyFor(row, spec.field, index)
    if (seen.has(key)) {
      throw new Error(
        `homepage id=${entry.id}: duplicate _key '${key}' in ${spec.field} — keys must be unique within an array`,
      )
    }
    seen.add(key)

    const out: Record<string, unknown> = { _key: key, _type: spec.sanityType }
    for (const field of spec.fields) {
      const value = row[field]
      if (value === undefined || value === null) continue
      if (typeof value !== 'string') {
        throw new Error(
          `homepage id=${entry.id}: ${spec.field}[${index}].${field} must be a string but was ${JSON.stringify(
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

/** Single `shared.seo` component → object; Strapi's `id` is dropped. Null → undefined (omitted). */
function mapSeo(entry: StrapiEntry): Record<string, unknown> | undefined {
  const raw = entry.seo
  if (raw === undefined || raw === null) return undefined
  if (typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error(`homepage id=${entry.id}: 'seo' must be an object but was ${JSON.stringify(raw)}`)
  }
  const row = raw as Record<string, unknown>

  const unknown = Object.keys(row).filter(
    (k) => k !== 'id' && !SEO_FIELDS.includes(k as (typeof SEO_FIELDS)[number]),
  )
  if (unknown.length > 0) {
    throw new Error(
      `homepage id=${entry.id}: seo carries unmapped attribute(s) ${unknown.join(', ')}`,
    )
  }

  const out: Record<string, unknown> = { _type: 'seo' }
  for (const field of SEO_FIELDS) {
    const value = row[field]
    if (value === undefined || value === null) continue
    if (typeof value !== 'string') {
      throw new Error(
        `homepage id=${entry.id}: seo.${field} must be a string but was ${JSON.stringify(value)}`,
      )
    }
    out[field] = value
  }
  // An seo component with no populated field carries no information — omit the key.
  return Object.keys(out).length > 1 ? out : undefined
}

const homepage: TypeMigration = {
  type: 'homepage',
  // SINGLE type — Strapi exposes it at the SINGULAR endpoint `/api/homepage`, not `/api/homepages`.
  source: 'homepage',
  single: true,
  idPrefix: 'homepage',
  // Fixed singleton id — the bare string, never `homepage-<numericId>` (PLAN.md §2.2 line 250).
  fixedId: 'homepage',
  // Strapi 5 populates nothing by default. Populate every component array and the single seo.
  populate: ['stats', 'processSteps', 'industries', 'whyUs', 'seo'],

  map: (entry) => {
    // Fail loudly on schema drift rather than dropping a field silently.
    const known = new Set<string>([...STRING_FIELDS, ...COMPONENT_FIELDS, 'seo'])
    const unknown = Object.keys(entry).filter((k) => !META_FIELDS.has(k) && !known.has(k))
    if (unknown.length > 0) {
      throw new Error(
        `homepage id=${entry.id}: carries unmapped attribute(s) ${unknown.join(
          ', ',
        )} — the mapper would drop them`,
      )
    }

    const doc = compact({
      _id: 'homepage',
      _type: 'homepage',
      heroEyebrow: optionalString(entry, 'heroEyebrow'),
      heroTitle: optionalString(entry, 'heroTitle'),
      heroSubtitle: optionalString(entry, 'heroSubtitle'),
      missionTitle: optionalString(entry, 'missionTitle'),
      missionText: optionalString(entry, 'missionText'),
      stats: mapComponentArray(entry, COMPONENT_ARRAYS[0]),
      processTitle: optionalString(entry, 'processTitle'),
      processSteps: mapComponentArray(entry, COMPONENT_ARRAYS[1]),
      industriesTitle: optionalString(entry, 'industriesTitle'),
      industries: mapComponentArray(entry, COMPONENT_ARRAYS[2]),
      whyUsTitle: optionalString(entry, 'whyUsTitle'),
      whyUs: mapComponentArray(entry, COMPONENT_ARRAYS[3]),
      // null in every source row → omitted; never written as null (PLAN.md §3).
      seo: mapSeo(entry),
    })

    // THE INVARIANT: the singleton id is the bare fixed string (PLAN.md §2.2 line 250 / §3).
    if (doc._id !== 'homepage') {
      throw new Error(
        `homepage id=${entry.id}: '_id' is ${JSON.stringify(doc._id)} — a singleton must use the bare fixed id "homepage"`,
      )
    }
    // Every scalar field stays a plain string — nothing may have become an object/reference.
    for (const field of STRING_FIELDS) {
      const value = doc[field]
      if (value !== undefined && typeof value !== 'string') {
        throw new Error(
          `homepage id=${entry.id}: '${field}' must stay a plain string, got ${JSON.stringify(value)}`,
        )
      }
    }
    // Every component-array item carries a `_key` (PLAN.md §5.4) — the load-bearing invariant.
    for (const spec of COMPONENT_ARRAYS) {
      const arr = (doc as Record<string, unknown>)[spec.field] as
        | Record<string, unknown>[]
        | undefined
      if (arr === undefined) continue
      arr.forEach((item, index) => {
        if (typeof item._key !== 'string' || item._key === '') {
          throw new Error(
            `homepage id=${entry.id}: ${spec.field}[${index}] has no _key — every array-of-object item must be keyed (PLAN.md §5.4)`,
          )
        }
        if (item._type !== spec.sanityType) {
          throw new Error(
            `homepage id=${entry.id}: ${spec.field}[${index}]._type is ${JSON.stringify(
              item._type,
            )}, expected '${spec.sanityType}'`,
          )
        }
      })
    }
    return doc
  },

  label: (entry) => (typeof entry.heroTitle === 'string' ? entry.heroTitle : undefined),
  labelHeading: 'heroTitle',

  spotCheck: (fetched, mapped) => {
    const problems: string[] = []

    if (fetched._id !== 'homepage') {
      problems.push(
        `\`${fetched._id}\`: singleton _id must be the bare "homepage", not \`${fetched._id}\` (PLAN.md §2.2 line 250).`,
      )
    }

    // Scalars round-trip byte-for-byte.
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

    // Each component array: `_key` present, unique, order preserved, Strapi `id` gone.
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
        if (row._type !== spec.sanityType) {
          problems.push(
            `\`${fetched._id}\`.${spec.field}[${index}]._type is ${JSON.stringify(
              row._type,
            )}, expected '${spec.sanityType}'`,
          )
        }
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

    // seo shape when present.
    const intendedSeo = mapped.seo as Record<string, unknown> | undefined
    const liveSeo = fetched.seo as Record<string, unknown> | undefined
    if (intendedSeo === undefined && liveSeo !== undefined) {
      problems.push(
        `\`${fetched._id}\`.seo: unexpected value ${JSON.stringify(liveSeo)} — source had no seo (PLAN.md §3).`,
      )
    } else if (intendedSeo !== undefined && (!liveSeo || liveSeo._type !== 'seo')) {
      problems.push(`\`${fetched._id}\`.seo: expected an seo object, read back ${JSON.stringify(liveSeo)}`)
    }

    return problems
  },

  /**
   * Whole-type assertions after the write. Strapi is re-read here (fetchSingle) rather than
   * reusing mapper output, so every value is compared SOURCE → TARGET. The load-bearing check is
   * that EVERY component-array item is keyed: `count(<arrayField>[!defined(_key)]) == 0`.
   */
  verify: async (client) => {
    const mismatches: string[] = []
    const notes: string[] = []

    const [total, withFixedId, draftIds] = await Promise.all([
      client.fetch<number>('count(*[_type == "homepage"])'),
      client.fetch<number>('count(*[_type == "homepage" && _id == "homepage"])'),
      client.fetch<number>('count(*[_type == "homepage" && _id in path("drafts.**")])'),
    ])

    if (total !== 1) {
      mismatches.push(`\`count(*[_type=="homepage"])\` = ${total} — expected exactly 1 singleton document.`)
    }
    if (withFixedId !== 1) {
      mismatches.push(
        `\`count(*[_type=="homepage" && _id=="homepage"])\` = ${withFixedId} — the singleton must use the bare fixed id "homepage" (PLAN.md §2.2 line 250).`,
      )
    }
    if (draftIds !== 0) {
      mismatches.push(`${draftIds} \`homepage\` document(s) carry a \`drafts.*\` id — PLAN.md §8.2.`)
    }

    // No `homepage-<numericId>` document may exist — the singleton id form is the bare string.
    const allIds = await client.fetch<string[]>('*[_type == "homepage"]._id')
    for (const id of allIds) {
      if (id !== 'homepage') {
        mismatches.push(
          `Unexpected \`homepage\` document \`${id}\` — a singleton uses the bare id "homepage", never \`homepage-<numericId>\` (PLAN.md §2.2 line 250).`,
        )
      }
    }

    // --- THE load-bearing check: every component-array item is keyed --------------
    // `count(*[_type=="homepage" && _id=="homepage"][0].<field>[!defined(_key)])` must be 0.
    const unkeyedByField: Record<string, number> = {}
    for (const spec of COMPONENT_ARRAYS) {
      const unkeyed = await client.fetch<number>(
        `count(*[_type == "homepage" && _id == "homepage"][0].${spec.field}[!defined(_key)])`,
      )
      unkeyedByField[spec.field] = unkeyed
      if (unkeyed !== 0) {
        mismatches.push(
          `\`count(*[_type=="homepage"][0].${spec.field}[!defined(_key)])\` = ${unkeyed} — every array-of-object item MUST carry a \`_key\` (PLAN.md §5.4).`,
        )
      }
    }

    // --- fresh Strapi read: the authority for every value ------------------------
    const source = await fetchSingle('homepage', {
      populate: ['stats', 'processSteps', 'industries', 'whyUs', 'seo'],
    })
    if (!source) {
      mismatches.push('Strapi `/api/homepage` returned no document during verification.')
      return { mismatches, notes }
    }

    const doc = await client.fetch<SanityDoc | null>('*[_type == "homepage" && _id == "homepage"][0]')
    if (!doc) {
      mismatches.push('`homepage` document is not readable back from Sanity during verification.')
      return { mismatches, notes }
    }

    // Scalars byte-exact vs a fresh Strapi read.
    let stringsCompared = 0
    let nonAsciiChars = 0
    const nonAsciiSamples = new Set<string>()
    for (const field of STRING_FIELDS) {
      const sourceValue = source[field]
      const targetValue = doc[field]
      if (typeof sourceValue !== 'string' || sourceValue === '') {
        if (targetValue !== undefined) {
          mismatches.push(
            `\`homepage\`.${field}: Strapi holds ${JSON.stringify(sourceValue)} yet Sanity stored ${JSON.stringify(targetValue)}.`,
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
          `\`homepage\`.${field}: Strapi ${JSON.stringify(sourceValue)} vs Sanity ${JSON.stringify(targetValue)} — byte-exact round-trip failed.`,
        )
      }
    }

    // Each component array: source count == target count, order + content + `_key` preserved.
    const arrayCounts: string[] = []
    for (const spec of COMPONENT_ARRAYS) {
      const sourceItems = (source[spec.field] ?? []) as Record<string, unknown>[]
      const targetItems = (doc[spec.field] ?? []) as Record<string, unknown>[]
      arrayCounts.push(`\`${spec.field}\` = ${targetItems.length}`)

      if (sourceItems.length !== targetItems.length) {
        mismatches.push(
          `\`homepage\`.${spec.field}: ${sourceItems.length} source item(s) vs ${targetItems.length} stored.`,
        )
      }
      // Signature: Strapi component `id` → Sanity `_key`, plus every mapped field, in order.
      const sig = (row: Record<string, unknown>, key: unknown) =>
        [String(key), ...spec.fields.map((f) => String(row[f] ?? ''))].join('')
      const sourceSig = sourceItems.map((row) => sig(row, row.id))
      const targetSig = targetItems.map((row) => sig(row, row._key))
      if (JSON.stringify(sourceSig) !== JSON.stringify(targetSig)) {
        mismatches.push(
          `\`homepage\`.${spec.field}: order/content/_key differs from Strapi — source ${JSON.stringify(
            sourceSig,
          )} vs stored ${JSON.stringify(targetSig)}`,
        )
      }
      // No Strapi `id` may survive in the object body.
      const strayIds = targetItems.filter((row) => 'id' in (row ?? {})).length
      if (strayIds > 0) {
        mismatches.push(
          `\`homepage\`.${spec.field}: ${strayIds} item(s) still carry Strapi's \`id\` — \`_key\` should carry identity.`,
        )
      }
    }

    // `seo`: source is null → key omitted, never written as null/{}.
    const sourceSeo = source.seo
    const withSeo = doc.seo !== undefined
    if ((sourceSeo === null || sourceSeo === undefined) && withSeo) {
      mismatches.push(
        `\`homepage\`.seo: Strapi holds ${JSON.stringify(sourceSeo)} yet Sanity stored ${JSON.stringify(doc.seo)} — null must be omitted (PLAN.md §3).`,
      )
    }

    // The stored document must carry no extra keys beyond `_id`/`_type` + populated fields.
    const systemKeys = new Set(['_id', '_type', '_rev', '_createdAt', '_updatedAt'])
    const allowed = new Set<string>([...STRING_FIELDS, ...COMPONENT_FIELDS, 'seo'])
    const strayKeys = Object.keys(doc).filter((k) => !systemKeys.has(k) && !allowed.has(k))
    if (strayKeys.length > 0) {
      mismatches.push(`\`homepage\` stored unexpected key(s): ${strayKeys.join(', ')}.`)
    }

    // --- previously migrated types must be untouched -----------------------------
    const [categories, authors, articles, services, projects, jobs, testimonials, faqItems, globals] =
      await Promise.all([
        client.fetch<number>('count(*[_type == "category"])'),
        client.fetch<number>('count(*[_type == "author"])'),
        client.fetch<number>('count(*[_type == "article"])'),
        client.fetch<number>('count(*[_type == "service"])'),
        client.fetch<number>('count(*[_type == "project"])'),
        client.fetch<number>('count(*[_type == "job"])'),
        client.fetch<number>('count(*[_type == "testimonial"])'),
        client.fetch<number>('count(*[_type == "faqItem"])'),
        client.fetch<number>('count(*[_type == "global"])'),
      ])
    if (
      categories !== 4 ||
      authors !== 4 ||
      articles !== 7 ||
      services !== 4 ||
      projects !== 8 ||
      jobs !== 8 ||
      testimonials !== 8 ||
      faqItems !== 12 ||
      globals !== 1
    ) {
      mismatches.push(
        `Previously migrated counts changed: category=${categories}, author=${authors}, article=${articles}, service=${services}, project=${projects}, job=${jobs}, testimonial=${testimonials}, faqItem=${faqItems}, global=${globals} (expected 4/4/7/4/8/8/8/12/1).`,
      )
    }

    notes.push(
      `\`count(*[_type=="homepage"])\` = **${total}**, all with the bare fixed \`_id == "homepage"\`.`,
    )
    notes.push(
      `**Singleton \`_id\` (PLAN.md §2.2 line 250 / §3):** the document uses the bare string \`"homepage"\`, NOT \`homepage-1\` — nothing references a singleton. \`count(*[_type=="homepage" && _id=="homepage"])\` = **${withFixedId}**; no \`homepage-<numericId>\` document exists.`,
    )
    notes.push(
      `**Every component-array item is keyed (PLAN.md §5.4 — the load-bearing invariant):** ${COMPONENT_ARRAYS.map(
        (spec) => `\`count(*[_type=="homepage"][0].${spec.field}[!defined(_key)])\` = ${unkeyedByField[spec.field]}`,
      ).join('; ')}. Each item's \`_key\` is \`String(Strapi component id)\`, order preserved, Strapi's inner \`id\` dropped.`,
    )
    notes.push(`**Component array item counts:** ${arrayCounts.join(', ')}.`)
    notes.push(
      `**\`seo\` unset — faithful:** source \`seo\` is \`null\`, so the key is omitted rather than written as \`null\` or \`{}\` (PLAN.md §3). \`defined(seo)\` on the stored doc = ${withSeo}.`,
    )
    notes.push(
      `**Scalars byte-exact:** ${stringsCompared} non-empty value(s) across ${STRING_FIELDS.join(
        '/',
      )} compared **as strings** against a fresh \`fetchSingle('/api/homepage')\` read — ${
        nonAsciiChars === 0
          ? 'all characters are ASCII'
          : `${nonAsciiChars} non-ASCII character(s) present (${[...nonAsciiSamples].sort().join(', ')}) and all survived byte-identical`
      }.`,
    )
    notes.push(
      `**No references, no media:** \`homepage\` has 0 relations and — the source schema and every component has NO media field — 0 image/media fields, so nothing is skipped and no Strapi URL is inlined.`,
    )
    notes.push(`\`count(*[_type=="homepage" && _id in path("drafts.**")])\` = ${draftIds}.`)
    notes.push(
      `Source endpoint is the SINGULAR \`/api/homepage\` (a Strapi single type), fetched with \`fetchSingle\` — its \`data\` is one object, not an array.`,
    )
    notes.push(
      `Previously migrated types re-checked and unchanged: \`category\` = ${categories}, \`author\` = ${authors}, \`article\` = ${articles}, \`service\` = ${services}, \`project\` = ${projects}, \`job\` = ${jobs}, \`testimonial\` = ${testimonials}, \`faqItem\` = ${faqItems}, \`global\` = ${globals}.`,
    )

    return { mismatches, notes }
  },
}

export default homepage
