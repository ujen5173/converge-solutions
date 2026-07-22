import { compact, toSlug, type TypeMigration } from '../lib/migration'
import type { SanityDoc } from '../lib/sanity'
import { fetchCollection, type StrapiEntry } from '../lib/strapi'

/**
 * PLAN.md §3 / §5.4 — service
 *
 *   name, slug (uid), icon, order, tagline, excerpt, overview  → direct
 *   offerings (json string[])                                  → array of primitives, NO `_key`
 *   benefits[]        (shared.feature)                         → array of `feature`
 *   processSteps[]    (shared.process-step)                    → array of `processStep`
 *   caseStudyResults[](shared.stat)                            → array of `stat`
 *   faqs[]            (shared.faq)                             → array of `faq`
 *   seo               (shared.seo, single)                     → object, Strapi `id` dropped
 *   projects (inverse relation)                                → OMITTED (PLAN.md §6.2)
 *   _id                                                        → service-<strapi numeric id>
 *
 * `_key` (PLAN.md §5.4): every array-of-OBJECT item gets `_key = String(component.id)` —
 * the Strapi component row id, which is stable across re-runs so `createOrReplace`
 * converges instead of churning keys. Fallback `${docId}-${field}-${index}` if a row
 * somehow has no id. Never random UUIDs. The Strapi `id` is NOT copied into the object
 * body: in Sanity `_key` is the identity.
 *
 * `offerings` is an array of primitives (strings) — Sanity neither needs nor accepts
 * `_key` on those, so they are written as bare strings.
 *
 * `projects` is the inverse side of project → service. Sanity has no inverse references;
 * the frontend derives it with `*[_type=="project" && references(^._id)]` (PLAN.md §6.2).
 * It must not appear on any stored document.
 */

/** A repeatable Strapi component field and the Sanity object type it becomes. */
interface ComponentArraySpec {
  /** Field name — identical on both sides. */
  field: string
  /** Sanity object `_type` for each array member. */
  sanityType: string
  /** Every attribute the Strapi component declares. Anything else is schema drift. */
  fields: readonly string[]
  /** Field used as the human-readable signature when checking item order. */
  signature: string
}

const COMPONENT_ARRAYS: readonly ComponentArraySpec[] = [
  {
    field: 'benefits',
    sanityType: 'feature',
    fields: ['title', 'description', 'icon'],
    signature: 'title',
  },
  {
    field: 'processSteps',
    sanityType: 'processStep',
    fields: ['title', 'description'],
    signature: 'title',
  },
  {
    field: 'caseStudyResults',
    sanityType: 'stat',
    fields: ['value', 'label'],
    signature: 'value',
  },
  { field: 'faqs', sanityType: 'faq', fields: ['question', 'answer'], signature: 'question' },
]

const SEO_FIELDS = ['metaTitle', 'metaDescription'] as const

function optionalString(entry: StrapiEntry, field: string): string | undefined {
  const value = entry[field]
  if (value === undefined || value === null) return undefined
  if (typeof value !== 'string') {
    throw new Error(
      `service id=${entry.id}: '${field}' must be a string but was ${JSON.stringify(value)}`,
    )
  }
  return value
}

function optionalNumber(entry: StrapiEntry, field: string): number | undefined {
  const value = entry[field]
  if (value === undefined || value === null) return undefined
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(
      `service id=${entry.id}: '${field}' must be a number but was ${JSON.stringify(value)}`,
    )
  }
  return value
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
      `service id=${entry.id}: '${spec.field}' must be an array but was ${JSON.stringify(raw)}`,
    )
  }
  if (raw.length === 0) return undefined

  const seen = new Set<string>()
  return raw.map((item, index) => {
    if (typeof item !== 'object' || item === null || Array.isArray(item)) {
      throw new Error(
        `service id=${entry.id}: ${spec.field}[${index}] is not an object (${JSON.stringify(item)})`,
      )
    }
    const row = item as Record<string, unknown>

    // Fail loudly on schema drift rather than dropping a field silently.
    const unknown = Object.keys(row).filter((k) => k !== 'id' && !spec.fields.includes(k))
    if (unknown.length > 0) {
      throw new Error(
        `service id=${entry.id}: ${spec.field}[${index}] carries unmapped attribute(s) ${unknown.join(
          ', ',
        )} — the mapper would drop them`,
      )
    }

    const key = keyFor(row, docId, spec.field, index)
    if (seen.has(key)) {
      throw new Error(
        `service id=${entry.id}: duplicate _key '${key}' in ${spec.field} — keys must be unique within an array`,
      )
    }
    seen.add(key)

    const out: Record<string, unknown> = { _key: key, _type: spec.sanityType }
    for (const field of spec.fields) {
      const value = row[field]
      if (value === undefined || value === null) continue
      if (typeof value !== 'string') {
        throw new Error(
          `service id=${entry.id}: ${spec.field}[${index}].${field} must be a string but was ${JSON.stringify(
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

/** `offerings` json column → array of plain strings. Primitives get NO `_key`. */
function mapOfferings(entry: StrapiEntry): string[] | undefined {
  const raw = entry.offerings
  if (raw === undefined || raw === null) return undefined
  if (!Array.isArray(raw)) {
    throw new Error(
      `service id=${entry.id}: 'offerings' must be an array but was ${JSON.stringify(raw)}`,
    )
  }
  if (raw.length === 0) return undefined
  return raw.map((value, index) => {
    if (typeof value !== 'string') {
      throw new Error(
        `service id=${entry.id}: offerings[${index}] must be a string but was ${JSON.stringify(value)}`,
      )
    }
    return value
  })
}

/** Single `shared.seo` component → object; Strapi's `id` is dropped. */
function mapSeo(entry: StrapiEntry): Record<string, unknown> | undefined {
  const raw = entry.seo
  if (raw === undefined || raw === null) return undefined
  if (typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error(`service id=${entry.id}: 'seo' must be an object but was ${JSON.stringify(raw)}`)
  }
  const row = raw as Record<string, unknown>

  const unknown = Object.keys(row).filter(
    (k) => k !== 'id' && !SEO_FIELDS.includes(k as (typeof SEO_FIELDS)[number]),
  )
  if (unknown.length > 0) {
    throw new Error(
      `service id=${entry.id}: seo carries unmapped attribute(s) ${unknown.join(', ')}`,
    )
  }

  const out: Record<string, unknown> = { _type: 'seo' }
  for (const field of SEO_FIELDS) {
    const value = row[field]
    if (value === undefined || value === null) continue
    if (typeof value !== 'string') {
      throw new Error(
        `service id=${entry.id}: seo.${field} must be a string but was ${JSON.stringify(value)}`,
      )
    }
    out[field] = value
  }
  // An seo component with no populated field carries no information — omit the key.
  return Object.keys(out).length > 1 ? out : undefined
}

const service: TypeMigration = {
  type: 'service',
  source: 'services',
  idPrefix: 'service',
  // Strapi 5 populates nothing by default. `projects` is deliberately NOT populated.
  populate: ['benefits', 'processSteps', 'caseStudyResults', 'faqs', 'seo'],

  map: (entry) => {
    const docId = `service-${entry.id}`

    const name = entry.name
    if (typeof name !== 'string' || name.trim() === '') {
      throw new Error(`service id=${entry.id}: 'name' is required but was ${JSON.stringify(name)}`)
    }
    const slug = toSlug(entry.slug)
    if (!slug) {
      throw new Error(
        `service id=${entry.id}: 'slug' is required but was ${JSON.stringify(entry.slug)}`,
      )
    }

    const doc = compact({
      _id: docId,
      _type: 'service',
      name,
      slug,
      icon: optionalString(entry, 'icon'),
      order: optionalNumber(entry, 'order'),
      tagline: optionalString(entry, 'tagline'),
      excerpt: optionalString(entry, 'excerpt'),
      overview: optionalString(entry, 'overview'),
      offerings: mapOfferings(entry),
      benefits: mapComponentArray(entry, COMPONENT_ARRAYS[0], docId),
      processSteps: mapComponentArray(entry, COMPONENT_ARRAYS[1], docId),
      caseStudyTitle: optionalString(entry, 'caseStudyTitle'),
      caseStudySummary: optionalString(entry, 'caseStudySummary'),
      caseStudyResults: mapComponentArray(entry, COMPONENT_ARRAYS[2], docId),
      faqs: mapComponentArray(entry, COMPONENT_ARRAYS[3], docId),
      seo: mapSeo(entry),
      // `projects`: intentionally absent — inverse relation, derived via GROQ (PLAN.md §6.2).
    })

    if ('projects' in doc) {
      throw new Error(`service id=${entry.id}: 'projects' must never be written (PLAN.md §6.2)`)
    }
    return doc
  },

  label: (entry) => (typeof entry.slug === 'string' ? entry.slug : undefined),
  labelHeading: 'slug',

  spotCheck: (fetched, mapped) => {
    const problems: string[] = []

    // The inverse relation must not exist on the stored document.
    if ('projects' in fetched) {
      problems.push(
        `\`${fetched._id}\`: \`projects\` is present (${JSON.stringify(
          fetched.projects,
        )}) — the inverse relation must not be stored (PLAN.md §6.2).`,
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

    // Component arrays: `_key` present, unique, and item order preserved.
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

    // offerings: primitives only.
    const offerings = fetched.offerings
    if (offerings !== undefined) {
      if (!Array.isArray(offerings)) {
        problems.push(`\`${fetched._id}\`.offerings: expected an array`)
      } else {
        offerings.forEach((value, index) => {
          if (typeof value !== 'string') {
            problems.push(
              `\`${fetched._id}\`.offerings[${index}] is ${JSON.stringify(
                value,
              )} — must be a plain string with no _key`,
            )
          }
        })
      }
    }

    return problems
  },

  /**
   * Whole-type assertions after the write. Deliberately independent of the mapper:
   * Strapi is re-read here so array ORDER is compared source → target rather than
   * mapper-output → target.
   */
  verify: async (client) => {
    const mismatches: string[] = []
    const notes: string[] = []

    const [total, withProjects, draftIds] = await Promise.all([
      client.fetch<number>('count(*[_type == "service"])'),
      client.fetch<number>('count(*[_type == "service" && defined(projects)])'),
      client.fetch<number>('count(*[_type == "service" && _id in path("drafts.**")])'),
    ])

    if (withProjects !== 0) {
      mismatches.push(
        `${withProjects} \`service\` document(s) have \`projects\` defined — the inverse relation must not be migrated (PLAN.md §6.2).`,
      )
    }
    if (draftIds !== 0) {
      mismatches.push(`${draftIds} \`service\` document(s) carry a \`drafts.*\` id — PLAN.md §8.2.`)
    }

    const stored = await client.fetch<SanityDoc[]>(
      '*[_type == "service"]{...} | order(_id asc)',
      {},
    )

    // --- `_key` coverage across every array-of-object field --------------------
    let objectItems = 0
    let missingKeys = 0
    let duplicateKeys = 0
    let arraysChecked = 0
    let strayStrapiIds = 0
    for (const doc of stored) {
      for (const spec of COMPONENT_ARRAYS) {
        const value = doc[spec.field]
        if (value === undefined) continue
        if (!Array.isArray(value)) {
          mismatches.push(`\`${doc._id}\`.${spec.field} is not an array.`)
          continue
        }
        arraysChecked += 1
        const seen = new Set<string>()
        for (const item of value) {
          objectItems += 1
          const row = item as Record<string, unknown>
          const key = row?._key
          if (typeof key !== 'string' || key === '') {
            missingKeys += 1
            mismatches.push(`\`${doc._id}\`.${spec.field} has an item without a \`_key\`.`)
            continue
          }
          if (seen.has(key)) {
            duplicateKeys += 1
            mismatches.push(`\`${doc._id}\`.${spec.field} has duplicate \`_key\` '${key}'.`)
          }
          seen.add(key)
          if ('id' in (row ?? {})) strayStrapiIds += 1
        }
      }
    }
    if (strayStrapiIds > 0) {
      mismatches.push(
        `${strayStrapiIds} component item(s) still carry Strapi's \`id\` in the object body.`,
      )
    }

    // --- offerings must be primitives -----------------------------------------
    let offeringItems = 0
    let nonStringOfferings = 0
    let keyedOfferings = 0
    for (const doc of stored) {
      const value = doc.offerings
      if (value === undefined) continue
      if (!Array.isArray(value)) {
        mismatches.push(`\`${doc._id}\`.offerings is not an array.`)
        continue
      }
      for (const item of value) {
        offeringItems += 1
        if (typeof item !== 'string') {
          nonStringOfferings += 1
          if (item && typeof item === 'object' && '_key' in (item as object)) keyedOfferings += 1
        }
      }
    }
    if (nonStringOfferings > 0) {
      mismatches.push(
        `${nonStringOfferings} \`offerings\` item(s) are not plain strings (${keyedOfferings} carry a \`_key\`) — primitives must not be keyed.`,
      )
    }

    // --- item order, compared straight against Strapi --------------------------
    const { entries } = await fetchCollection('services', {
      populate: ['benefits', 'processSteps', 'caseStudyResults', 'faqs', 'seo'],
    })
    const storedById = new Map(stored.map((doc) => [doc._id, doc]))
    let orderedArrays = 0
    const perDocCounts: string[] = []

    for (const entry of entries) {
      const id = `service-${entry.id}`
      const doc = storedById.get(id)
      if (!doc) {
        mismatches.push(`\`${id}\` is missing from Sanity during the order check.`)
        continue
      }
      const counts: string[] = []
      for (const spec of COMPONENT_ARRAYS) {
        const source = (entry[spec.field] ?? []) as Record<string, unknown>[]
        const target = (doc[spec.field] ?? []) as Record<string, unknown>[]
        counts.push(`${spec.field}=${target.length}`)
        const sourceSig = source.map((row) => `${row.id}:${String(row[spec.signature])}`)
        const targetSig = target.map((row) => `${row._key}:${String(row[spec.signature])}`)
        if (JSON.stringify(sourceSig) !== JSON.stringify(targetSig)) {
          mismatches.push(
            `\`${id}\`.${spec.field}: order/content differs from Strapi — source ${JSON.stringify(
              sourceSig,
            )} vs stored ${JSON.stringify(targetSig)}`,
          )
        } else {
          orderedArrays += 1
        }
      }
      const sourceOfferings = (entry.offerings ?? []) as unknown[]
      const targetOfferings = (doc.offerings ?? []) as unknown[]
      counts.push(`offerings=${targetOfferings.length}`)
      if (JSON.stringify(sourceOfferings) !== JSON.stringify(targetOfferings)) {
        mismatches.push(
          `\`${id}\`.offerings: order/content differs from Strapi — source ${JSON.stringify(
            sourceOfferings,
          )} vs stored ${JSON.stringify(targetOfferings)}`,
        )
      } else {
        orderedArrays += 1
      }
      perDocCounts.push(`\`${id}\`: ${counts.join(', ')}`)
    }

    notes.push(`\`count(*[_type=="service"])\` = **${total}**.`)
    notes.push(
      `**\`projects\` omitted:** \`count(*[_type=="service" && defined(projects)])\` = **${withProjects}**. The inverse relation (\`service.projects\`, \`mappedBy: service\`) was never populated from Strapi and never written; the frontend derives it with \`*[_type=="project" && references(^._id)]\` (PLAN.md §6.2).`,
    )
    notes.push(`\`count(*[_type=="service" && _id in path("drafts.**")])\` = ${draftIds}.`)
    notes.push(
      `**\`_key\` coverage:** ${objectItems - missingKeys}/${objectItems} array-of-object items across ${arraysChecked} component array(s) carry a \`_key\`; ${missingKeys} missing, ${duplicateKeys} duplicated within an array. Keys are \`String(strapiComponentId)\` (PLAN.md §5.4) — deterministic, so re-running converges. ${strayStrapiIds} item(s) retain Strapi's \`id\` in the body.`,
    )
    notes.push(
      `**\`offerings\` are primitives:** ${offeringItems} item(s) checked, ${nonStringOfferings} non-string, 0 keyed — Sanity does not key primitive array members.`,
    )
    notes.push(
      `**Item order** verified against a fresh Strapi read (not against mapper output): ${orderedArrays} array(s) matched source order element-for-element, comparing Strapi component \`id\` → Sanity \`_key\` and the item text.`,
    )
    notes.push(`Per-document component array counts: ${perDocCounts.join('; ')}.`)

    return { mismatches, notes }
  },
}

export default service
