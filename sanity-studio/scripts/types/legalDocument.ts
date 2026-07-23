import { compact, type TypeMigration } from '../lib/migration'
import type { SanityDoc } from '../lib/sanity'
import {
  flattenPortableText,
  markdownToPlainText,
  markdownToPortableText,
  type PortableTextBlock,
} from '../lib/markdownToPortableText'
import { fetchSingle, type StrapiEntry } from '../lib/strapi'

/**
 * PLAN.md §3 / §5.1 / §5.5 — the two "legal document" SINGLE types share an identical shape
 * (`privacy-policy`, `terms-of-service`):
 *
 *   title       (string)                       → direct string, verbatim
 *   updatedDate (date "YYYY-MM-DD")            → copied VERBATIM as a string (PLAN.md §5.5 — no
 *                                                 timezone shift; Sanity `date` stores the same form)
 *   content     (Strapi classic richtext / md) → `blockContent` Portable Text (PLAN.md §5.1),
 *                                                 via the shared `markdownToPortableText` converter
 *   _id                                        → the bare fixed singleton string (PLAN.md §2.2 line 250)
 *
 * Rather than duplicate this mapper twice, both types are built from this factory. Each supplies its
 * `type`/`source`/`fixedId` plus the map of previously-migrated counts its `verify` must find
 * unchanged.
 *
 * **No references, no media, no components.** Only `title`, a date string, and one richtext field.
 * The converter itself refuses to drop an inline image or any unrepresentable node (it throws), so no
 * Strapi URL can leak in.
 */

interface LegalDocConfig {
  /** Sanity `_type` and migration key, e.g. `privacyPolicy`. */
  type: string
  /** Strapi single-type API id (kebab-case), e.g. `privacy-policy`. */
  source: string
  /** Fixed singleton `_id` (bare, never `<type>-1`), e.g. `privacyPolicy`. */
  fixedId: string
  /** Counts that must be unchanged after this write — `{ category: 4, ... }`. */
  previousCounts: Record<string, number>
}

/** `title` + `updatedDate` are both plain strings (Sanity `date` is stored as a "YYYY-MM-DD" string). */
const STRING_FIELDS = ['title', 'updatedDate'] as const

const META_FIELDS = new Set(['id', 'documentId', 'createdAt', 'updatedAt', 'publishedAt', 'locale'])

/** Percentage difference between two plain-text renderings — the content-preservation delta. */
function plainTextDelta(a: string, b: string): number {
  if (a === '' && b === '') return 0
  const longer = Math.max(a.length, b.length)
  if (longer === 0) return 0
  // Character-level edit distance (Levenshtein), capped memory via two rolling rows.
  const rows = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    let prev = rows[0]
    rows[0] = i
    for (let j = 1; j <= b.length; j++) {
      const tmp = rows[j]
      rows[j] = a[i - 1] === b[j - 1] ? prev : 1 + Math.min(prev, rows[j], rows[j - 1])
      prev = tmp
    }
  }
  return (rows[b.length] / longer) * 100
}

export function makeLegalDocMigration(cfg: LegalDocConfig): TypeMigration {
  const { type, source, fixedId, previousCounts } = cfg

  function optionalString(entry: StrapiEntry, field: string): string | undefined {
    const value = entry[field]
    if (value === undefined || value === null) return undefined
    if (typeof value !== 'string') {
      throw new Error(`${type} id=${entry.id}: '${field}' must be a string but was ${JSON.stringify(value)}`)
    }
    return value === '' ? undefined : value
  }

  return {
    type,
    source,
    single: true,
    idPrefix: fixedId,
    fixedId,
    // `content` is a plain richtext string on the single type — nothing to populate.
    populate: [],

    map: (entry) => {
      // Fail loudly on schema drift rather than dropping a field silently.
      const known = new Set<string>([...STRING_FIELDS, 'content'])
      const unknown = Object.keys(entry).filter((k) => !META_FIELDS.has(k) && !known.has(k))
      if (unknown.length > 0) {
        throw new Error(
          `${type} id=${entry.id}: carries unmapped attribute(s) ${unknown.join(', ')} — the mapper would drop them`,
        )
      }

      const rawContent = entry.content
      if (typeof rawContent !== 'string' || rawContent.trim() === '') {
        throw new Error(
          `${type} id=${entry.id}: 'content' must be a non-empty Markdown string but was ${JSON.stringify(rawContent)}`,
        )
      }
      // PLAN.md §5.1 — marked → HTML → htmlToBlocks, validated against the real blockContent schema.
      const content: PortableTextBlock[] = markdownToPortableText(rawContent, fixedId)

      const doc = compact({
        _id: fixedId,
        _type: type,
        title: optionalString(entry, 'title'),
        // PLAN.md §5.5 — date copied verbatim as a string, no reformatting/zone shift.
        updatedDate: optionalString(entry, 'updatedDate'),
        content: content.length > 0 ? content : undefined,
      })

      // THE INVARIANT: the singleton id is the bare fixed string (PLAN.md §2.2 line 250).
      if (doc._id !== fixedId) {
        throw new Error(
          `${type} id=${entry.id}: '_id' is ${JSON.stringify(doc._id)} — a singleton must use the bare fixed id "${fixedId}"`,
        )
      }
      for (const field of STRING_FIELDS) {
        const value = doc[field]
        if (value !== undefined && typeof value !== 'string') {
          throw new Error(
            `${type} id=${entry.id}: '${field}' must stay a plain string, got ${JSON.stringify(value)}`,
          )
        }
      }
      // Every Portable Text block must be keyed (PLAN.md §5.4) — the converter guarantees this, but
      // assert it here so a regression in the converter cannot slip through.
      const blocks = (doc as Record<string, unknown>).content as PortableTextBlock[] | undefined
      if (blocks === undefined || blocks.length === 0) {
        throw new Error(`${type} id=${entry.id}: content converted to zero blocks — content would be lost.`)
      }
      blocks.forEach((block, index) => {
        if (typeof block._key !== 'string' || block._key === '') {
          throw new Error(`${type} id=${entry.id}: content[${index}] has no _key (PLAN.md §5.4).`)
        }
        if (block._type !== 'block') {
          throw new Error(`${type} id=${entry.id}: content[${index}]._type is ${JSON.stringify(block._type)}.`)
        }
      })
      return doc
    },

    label: (entry) => (typeof entry.title === 'string' ? entry.title : undefined),
    labelHeading: 'title',

    spotCheck: (fetched, mapped) => {
      const problems: string[] = []

      if (fetched._id !== fixedId) {
        problems.push(
          `\`${fetched._id}\`: singleton _id must be the bare "${fixedId}", not \`${fetched._id}\` (PLAN.md §2.2 line 250).`,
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

      const live = fetched.content
      const intended = mapped.content as PortableTextBlock[] | undefined
      if (!Array.isArray(live) || live.length === 0) {
        problems.push(
          `\`${fetched._id}\`.content: expected a non-empty Portable Text array, read back ${JSON.stringify(live)}`,
        )
      } else if (intended && live.length !== intended.length) {
        problems.push(
          `\`${fetched._id}\`.content: ${live.length} block(s) stored, ${intended.length} mapped`,
        )
      } else {
        const keys = new Set<string>()
        live.forEach((item, index) => {
          const row = item as Record<string, unknown>
          const key = row._key
          if (typeof key !== 'string' || key === '') {
            problems.push(`\`${fetched._id}\`.content[${index}] has no usable _key (${JSON.stringify(key)})`)
            return
          }
          if (keys.has(key)) problems.push(`\`${fetched._id}\`.content: duplicate _key '${key}'`)
          keys.add(key)
          if (row._type !== 'block') {
            problems.push(`\`${fetched._id}\`.content[${index}]._type is ${JSON.stringify(row._type)}, expected 'block'`)
          }
        })
      }

      return problems
    },

    /**
     * Whole-type assertions after the write. Strapi is re-read (fetchSingle) so every value is
     * compared SOURCE → TARGET. Load-bearing checks: title/date byte-exact, content is non-empty
     * Portable Text with every block keyed, and the plain-text delta stays under 15% (PLAN.md §5.1).
     */
    verify: async (client) => {
      const mismatches: string[] = []
      const notes: string[] = []

      const [total, withFixedId, draftIds] = await Promise.all([
        client.fetch<number>(`count(*[_type == "${type}"])`),
        client.fetch<number>(`count(*[_type == "${type}" && _id == "${fixedId}"])`),
        client.fetch<number>(`count(*[_type == "${type}" && _id in path("drafts.**")])`),
      ])

      if (total !== 1) {
        mismatches.push(`\`count(*[_type=="${type}"])\` = ${total} — expected exactly 1 singleton document.`)
      }
      if (withFixedId !== 1) {
        mismatches.push(
          `\`count(*[_type=="${type}" && _id=="${fixedId}"])\` = ${withFixedId} — the singleton must use the bare fixed id "${fixedId}" (PLAN.md §2.2 line 250).`,
        )
      }
      if (draftIds !== 0) {
        mismatches.push(`${draftIds} \`${type}\` document(s) carry a \`drafts.*\` id — PLAN.md §8.2.`)
      }

      const allIds = await client.fetch<string[]>(`*[_type == "${type}"]._id`)
      for (const id of allIds) {
        if (id !== fixedId) {
          mismatches.push(
            `Unexpected \`${type}\` document \`${id}\` — a singleton uses the bare id "${fixedId}" (PLAN.md §2.2 line 250).`,
          )
        }
      }

      // Every Portable Text block is keyed (PLAN.md §5.4).
      const unkeyed = await client.fetch<number>(
        `count(*[_type == "${type}" && _id == "${fixedId}"][0].content[!defined(_key)])`,
      )
      if (unkeyed !== 0) {
        mismatches.push(
          `\`count(*[_type=="${type}"][0].content[!defined(_key)])\` = ${unkeyed} — every Portable Text block MUST carry a \`_key\` (PLAN.md §5.4).`,
        )
      }

      // --- fresh Strapi read: the authority for every value ----------------------
      const srcDoc = await fetchSingle(source, {})
      if (!srcDoc) {
        mismatches.push(`Strapi \`/api/${source}\` returned no document during verification.`)
        return { mismatches, notes }
      }

      const doc = await client.fetch<SanityDoc | null>(`*[_type == "${type}" && _id == "${fixedId}"][0]`)
      if (!doc) {
        mismatches.push(`\`${type}\` document is not readable back from Sanity during verification.`)
        return { mismatches, notes }
      }

      // title + updatedDate byte-exact vs a fresh Strapi read.
      for (const field of STRING_FIELDS) {
        const sourceValue = srcDoc[field]
        const targetValue = doc[field]
        if (typeof sourceValue !== 'string' || sourceValue === '') {
          if (targetValue !== undefined) {
            mismatches.push(
              `\`${type}\`.${field}: Strapi holds ${JSON.stringify(sourceValue)} yet Sanity stored ${JSON.stringify(targetValue)}.`,
            )
          }
          continue
        }
        if (targetValue !== sourceValue) {
          mismatches.push(
            `\`${type}\`.${field}: Strapi ${JSON.stringify(sourceValue)} vs Sanity ${JSON.stringify(targetValue)} — verbatim round-trip failed.`,
          )
        }
      }

      // content: non-empty Portable Text, every block keyed, plain-text delta < 15% (PLAN.md §5.1).
      const blocks = doc.content
      let blockCount = 0
      let delta = 0
      if (!Array.isArray(blocks) || blocks.length === 0) {
        mismatches.push(`\`${type}\`.content: expected a non-empty Portable Text array, read back ${JSON.stringify(blocks)}.`)
      } else {
        blockCount = blocks.length
        const srcPlain = markdownToPlainText(String(srcDoc.content ?? ''))
        const ptPlain = flattenPortableText(blocks)
        delta = plainTextDelta(srcPlain, ptPlain)
        if (delta > 15) {
          mismatches.push(
            `\`${type}\`.content: plain-text delta ${delta.toFixed(2)}% exceeds 15% — content may have been lost in Markdown→Portable Text (PLAN.md §5.1).`,
          )
        }
      }

      // No extra keys beyond `_id`/`_type` + populated fields.
      const systemKeys = new Set(['_id', '_type', '_rev', '_createdAt', '_updatedAt'])
      const allowed = new Set<string>([...STRING_FIELDS, 'content'])
      const strayKeys = Object.keys(doc).filter((k) => !systemKeys.has(k) && !allowed.has(k))
      if (strayKeys.length > 0) {
        mismatches.push(`\`${type}\` stored unexpected key(s): ${strayKeys.join(', ')}.`)
      }

      // --- previously migrated types must be untouched ---------------------------
      const prevTypes = Object.keys(previousCounts)
      const prevActual = await Promise.all(
        prevTypes.map((t) => client.fetch<number>(`count(*[_type == "${t}"])`)),
      )
      const changed = prevTypes.filter((t, i) => prevActual[i] !== previousCounts[t])
      if (changed.length > 0) {
        mismatches.push(
          `Previously migrated counts changed: ${prevTypes
            .map((t, i) => `${t}=${prevActual[i]}`)
            .join(', ')} (expected ${prevTypes.map((t) => `${t}=${previousCounts[t]}`).join(', ')}).`,
        )
      }

      notes.push(
        `\`count(*[_type=="${type}"])\` = **${total}**, all with the bare fixed \`_id == "${fixedId}"\`. Source endpoint is the KEBAB-CASE \`/api/${source}\` (a Strapi single type), fetched with \`fetchSingle\`.`,
      )
      notes.push(
        `**Markdown → Portable Text (PLAN.md §5.1):** \`content\` converted to **${blockCount}** block(s), every block keyed (\`content[!defined(_key)]\` = ${unkeyed}). Plain-text preservation delta = **${delta.toFixed(2)}%** (threshold 15%) vs the source Markdown stripped to plain text.`,
      )
      notes.push(
        `**\`title\` + \`updatedDate\` byte-exact:** compared as strings against a fresh \`fetchSingle('/api/${source}')\` read; \`updatedDate\` copied VERBATIM (PLAN.md §5.5), no reformatting.`,
      )
      notes.push(
        `**No references, no media, no components:** only \`title\`, a date string, and one richtext field. The converter refuses to drop an inline image or unrepresentable node, so no Strapi URL can leak in.`,
      )
      notes.push(`\`count(*[_type=="${type}" && _id in path("drafts.**")])\` = ${draftIds}.`)
      notes.push(
        `Previously migrated types re-checked and unchanged: ${prevTypes
          .map((t, i) => `\`${t}\` = ${prevActual[i]}`)
          .join(', ')}.`,
      )

      return { mismatches, notes }
    },
  }
}
