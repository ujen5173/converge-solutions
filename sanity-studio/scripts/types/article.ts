import { compact, toSlug, type TypeMigration } from '../lib/migration'
import {
  flattenPortableText,
  markdownToPlainText,
  markdownToPortableText,
  type PortableTextBlock,
} from '../lib/markdownToPortableText'
import type { SanityDoc } from '../lib/sanity'
import { fetchCollection, type StrapiEntry } from '../lib/strapi'

/**
 * PLAN.md §3 / §5.1 / §5.5 / §5.6 / §6 — article (depends on `category` + `author`,
 * both migrated first).
 *
 *   title (required), excerpt                        → direct strings
 *   slug (uid)                                        → {_type:'slug', current}
 *   content (richtext / Markdown)                     → Portable Text (blockContent) via §5.1
 *   publishedDate (date-only)                         → copied VERBATIM, no reparse (§5.5)
 *   readingTime (integer)                             → direct number
 *   featured (boolean, default false)                 → explicit boolean, `false` WRITTEN (§5.6)
 *   category (manyToOne relation)                     → {_type:'reference', _ref:'category-<id>'}
 *   author   (manyToOne relation)                     → {_type:'reference', _ref:'author-<id>'}
 *                                                       — omitted when null, never a dangling ref
 *   seo (shared.seo, single)                          → object; null in every source row → omitted
 *   _id                                               → article-<strapi numeric id>
 *
 * **Markdown → Portable Text (PLAN.md §5.1).** `content` is a Strapi classic-richtext
 * Markdown string. `markdownToPortableText` runs marked → HTML → `htmlToBlocks` compiled
 * against the real `blockContent` schema, with a deterministic per-document key generator so
 * re-runs converge. Every block/span gets a `_key`; anything the schema cannot represent (an
 * embedded image, an unknown style) throws rather than being dropped. The source audit found
 * only h2 headings, bold, ordered + unordered lists — plus genuine `*italic*` emphasis in a few
 * rows, all of which the `blockContent` schema (`h2–h4`, `strong`/`em`/`code`, `bullet`/`number`)
 * represents. No code blocks, links, images, tables or blockquotes are present.
 *
 * **References (PLAN.md §6.1/§6.2/§6.3).** `category`/`author` are owning manyToOne edges. Each
 * becomes a strong reference using the related numeric Strapi `id` (`category-<id>` / `author-<id>`),
 * which resolves against documents migrated earlier without a lookup table. A null relation omits
 * the key entirely — a `_ref` to a nonexistent `_id` fails validation on publish. `verify` re-reads
 * Sanity and asserts every ref dereferences to a document of the correct type.
 *
 * **`featured: false` is WRITTEN, not omitted (PLAN.md §5.6)** so GROQ `featured == true` /
 * `!= true` filters agree across every document.
 *
 * **`seo` is null in all 7 source rows → omitted** (never written as `null`/`{}`).
 */

const SEO_FIELDS = ['metaTitle', 'metaDescription'] as const

/** Field-level anomalies with no per-field channel in the contract; folded into the report. */
const fieldWarnings: string[] = []

function optionalString(entry: StrapiEntry, field: string): string | undefined {
  const value = entry[field]
  if (value === undefined || value === null) return undefined
  if (typeof value !== 'string') {
    throw new Error(
      `article id=${entry.id}: '${field}' must be a string but was ${JSON.stringify(value)}`,
    )
  }
  return value === '' ? undefined : value
}

function optionalNumber(entry: StrapiEntry, field: string): number | undefined {
  const value = entry[field]
  if (value === undefined || value === null) return undefined
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(
      `article id=${entry.id}: '${field}' must be a number but was ${JSON.stringify(value)}`,
    )
  }
  return value
}

/**
 * `featured` → a real boolean, ALWAYS present (PLAN.md §5.6). Strapi declares `default: false`,
 * so a null/absent value is written as that declared default rather than dropped.
 */
function mapFeatured(entry: StrapiEntry): boolean {
  const raw = entry.featured
  if (typeof raw === 'boolean') return raw
  if (raw === undefined || raw === null) {
    fieldWarnings.push(
      `\`article-${entry.id}\`.featured: source held ${JSON.stringify(
        raw,
      )}; wrote the Strapi schema default \`false\` rather than omitting the field (PLAN.md §5.6).`,
    )
    return false
  }
  if (raw === 0 || raw === 1) {
    fieldWarnings.push(
      `\`article-${entry.id}\`.featured: source held the integer ${raw}; coerced to \`${raw === 1}\` (PLAN.md §5.6).`,
    )
    return raw === 1
  }
  throw new Error(
    `article id=${entry.id}: 'featured' must be a boolean but was ${JSON.stringify(raw)}`,
  )
}

/**
 * A manyToOne relation → `{_type:'reference', _ref:'<prefix>-<numericId>'}` (PLAN.md §6.1/§6.2).
 * Omitted (key absent) when null — never a `_ref` to a nonexistent `_id` (PLAN.md §6.3).
 */
function mapRef(
  entry: StrapiEntry,
  field: string,
  prefix: string,
): { _type: 'reference'; _ref: string } | undefined {
  const raw = entry[field]
  if (raw === undefined || raw === null) return undefined
  if (typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error(
      `article id=${entry.id}: '${field}' must be an object relation but was ${JSON.stringify(raw)}`,
    )
  }
  const id = (raw as Record<string, unknown>).id
  if (typeof id !== 'number' || !Number.isFinite(id)) {
    throw new Error(
      `article id=${entry.id}: '${field}' relation carries no numeric id (${JSON.stringify(id)})`,
    )
  }
  return { _type: 'reference', _ref: `${prefix}-${id}` }
}

/** Single `shared.seo` component → object; Strapi's `id` dropped. Null → undefined. */
function mapSeo(entry: StrapiEntry): Record<string, unknown> | undefined {
  const raw = entry.seo
  if (raw === undefined || raw === null) return undefined
  if (typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error(`article id=${entry.id}: 'seo' must be an object but was ${JSON.stringify(raw)}`)
  }
  const row = raw as Record<string, unknown>
  const unknown = Object.keys(row).filter(
    (k) => k !== 'id' && !SEO_FIELDS.includes(k as (typeof SEO_FIELDS)[number]),
  )
  if (unknown.length > 0) {
    throw new Error(
      `article id=${entry.id}: seo carries unmapped attribute(s) ${unknown.join(', ')}`,
    )
  }
  const out: Record<string, unknown> = { _type: 'seo' }
  for (const field of SEO_FIELDS) {
    const value = row[field]
    if (value === undefined || value === null) continue
    if (typeof value !== 'string') {
      throw new Error(
        `article id=${entry.id}: seo.${field} must be a string but was ${JSON.stringify(value)}`,
      )
    }
    out[field] = value
  }
  return Object.keys(out).length > 1 ? out : undefined
}

/** `content` Markdown → Portable Text (PLAN.md §5.1). Undefined when there is no content. */
function mapContent(entry: StrapiEntry, docId: string): PortableTextBlock[] | undefined {
  const raw = entry.content
  if (raw === undefined || raw === null) return undefined
  if (typeof raw !== 'string') {
    throw new Error(
      `article id=${entry.id}: 'content' must be a Markdown string but was ${JSON.stringify(raw)}`,
    )
  }
  if (raw.trim() === '') return undefined
  return markdownToPortableText(raw, docId)
}

const article: TypeMigration = {
  type: 'article',
  source: 'articles',
  idPrefix: 'article',
  // Strapi 5 populates nothing by default. Both relations + the seo component.
  populate: ['category', 'author', 'seo'],

  map: (entry) => {
    const docId = `article-${entry.id}`

    const title = entry.title
    if (typeof title !== 'string' || title.trim() === '') {
      throw new Error(`article id=${entry.id}: 'title' is required but was ${JSON.stringify(title)}`)
    }
    const slug = toSlug(entry.slug)
    if (!slug) {
      throw new Error(
        `article id=${entry.id}: 'slug' is required but was ${JSON.stringify(entry.slug)}`,
      )
    }

    const doc = compact({
      _id: docId,
      _type: 'article',
      title,
      slug,
      excerpt: optionalString(entry, 'excerpt'),
      content: mapContent(entry, docId),
      // Date-only string copied verbatim — no Date parse/reserialise (PLAN.md §5.5).
      publishedDate: optionalString(entry, 'publishedDate'),
      readingTime: optionalNumber(entry, 'readingTime'),
      featured: mapFeatured(entry),
      category: mapRef(entry, 'category', 'category'),
      author: mapRef(entry, 'author', 'author'),
      seo: mapSeo(entry),
    })

    // §5.6 invariant: `compact` strips only `undefined`, so `false` must have survived.
    if (typeof doc.featured !== 'boolean') {
      throw new Error(
        `article id=${entry.id}: 'featured' left the mapper as ${JSON.stringify(
          doc.featured,
        )} — it must be an explicit boolean, never omitted (PLAN.md §5.6)`,
      )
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

    // `featured` present AND boolean — the point of §5.6.
    if (!('featured' in fetched)) {
      problems.push(
        `\`${fetched._id}\`.featured: absent from the stored document — \`false\` must be written, not omitted (PLAN.md §5.6).`,
      )
    } else if (typeof fetched.featured !== 'boolean') {
      problems.push(`\`${fetched._id}\`.featured is ${JSON.stringify(fetched.featured)} — not a boolean.`)
    } else if (fetched.featured !== mapped.featured) {
      problems.push(
        `\`${fetched._id}\`.featured: mapped ${String(mapped.featured)}, read back ${String(fetched.featured)}.`,
      )
    }

    // category + author reference shape (when the mapper intended one).
    for (const [field, prefix] of [
      ['category', 'category'],
      ['author', 'author'],
    ] as const) {
      const intended = mapped[field] as { _ref?: string } | undefined
      const live = fetched[field] as { _type?: string; _ref?: string } | undefined
      if (intended === undefined) {
        if (live !== undefined) {
          problems.push(
            `\`${fetched._id}\`.${field}: unexpected value ${JSON.stringify(live)} — source had none (PLAN.md §6.3).`,
          )
        }
        continue
      }
      if (!live || typeof live !== 'object') {
        problems.push(`\`${fetched._id}\`.${field}: expected a reference, read back ${JSON.stringify(live)}`)
        continue
      }
      if (live._type !== 'reference') {
        problems.push(
          `\`${fetched._id}\`.${field}._type is ${JSON.stringify(live._type)}, expected 'reference'`,
        )
      }
      if (live._ref !== intended._ref) {
        problems.push(
          `\`${fetched._id}\`.${field}._ref is ${JSON.stringify(live._ref)}, expected ${JSON.stringify(intended._ref)}`,
        )
      }
      if (typeof live._ref === 'string' && !live._ref.startsWith(`${prefix}-`)) {
        problems.push(
          `\`${fetched._id}\`.${field}._ref ${JSON.stringify(live._ref)} does not point at a \`${prefix}-*\` document.`,
        )
      }
    }

    // Portable Text: non-empty, every block + span has a _key, styles/lists valid.
    const content = fetched.content
    if (mapped.content !== undefined) {
      if (!Array.isArray(content) || content.length === 0) {
        problems.push(
          `\`${fetched._id}\`.content: expected a non-empty Portable Text array, read back ${JSON.stringify(content)}`,
        )
      } else {
        const keys = new Set<string>()
        content.forEach((b, i) => {
          const block = b as Record<string, unknown>
          if (block._type !== 'block') {
            problems.push(`\`${fetched._id}\`.content[${i}] is a \`${String(block._type)}\`, not a text block.`)
            return
          }
          const key = block._key
          if (typeof key !== 'string' || key === '') {
            problems.push(`\`${fetched._id}\`.content[${i}] has no _key.`)
          } else if (keys.has(key)) {
            problems.push(`\`${fetched._id}\`.content[${i}] duplicate _key '${key}'.`)
          } else {
            keys.add(key)
          }
          const children = block.children
          if (!Array.isArray(children) || children.length === 0) {
            problems.push(`\`${fetched._id}\`.content[${i}] has no children spans.`)
          } else {
            for (const c of children) {
              const span = c as Record<string, unknown>
              if (typeof span._key !== 'string' || span._key === '') {
                problems.push(`\`${fetched._id}\`.content[${i}] has a span without a _key.`)
                break
              }
            }
          }
        })
      }
    }

    return problems
  },

  /**
   * Whole-type assertions after the write — Strapi is re-read so every value is compared
   * SOURCE → TARGET. Load-bearing checks: both reference edges dereference, and the Portable
   * Text is non-empty with headings/lists/marks surviving.
   */
  verify: async (client) => {
    const mismatches: string[] = []
    const notes: string[] = []

    const [total, withFeatured, featuredTrue, featuredFalse, withCategory, withAuthor, withSeo, withContent, draftIds] =
      await Promise.all([
        client.fetch<number>('count(*[_type == "article"])'),
        client.fetch<number>('count(*[_type == "article" && defined(featured)])'),
        client.fetch<number>('count(*[_type == "article" && featured == true])'),
        client.fetch<number>('count(*[_type == "article" && featured == false])'),
        client.fetch<number>('count(*[_type == "article" && defined(category)])'),
        client.fetch<number>('count(*[_type == "article" && defined(author)])'),
        client.fetch<number>('count(*[_type == "article" && defined(seo)])'),
        client.fetch<number>('count(*[_type == "article" && defined(content)])'),
        client.fetch<number>('count(*[_type == "article" && _id in path("drafts.**")])'),
      ])

    if (draftIds !== 0) {
      mismatches.push(`${draftIds} \`article\` document(s) carry a \`drafts.*\` id — PLAN.md §8.2.`)
    }

    // --- CRITICAL: reference integrity for BOTH edges ---------------------------
    for (const [field, prefix, targetType] of [
      ['category', 'category', 'category'],
      ['author', 'author', 'author'],
    ] as const) {
      const dangling = await client.fetch<{ _id: string; ref: string }[]>(
        `*[_type == "article" && defined(${field}) && !defined(${field}->._id)]{_id, "ref": ${field}._ref}`,
      )
      for (const row of dangling) {
        mismatches.push(
          `\`${row._id}\`.${field}._ref \`${row.ref}\` is DANGLING — no such document exists (PLAN.md §6.3).`,
        )
      }
      const wrongType = await client.fetch<{ _id: string; ref: string }[]>(
        `*[_type == "article" && defined(${field}) && ${field}->._type != "${targetType}"]{_id, "ref": ${field}._ref}`,
      )
      for (const row of wrongType) {
        mismatches.push(
          `\`${row._id}\`.${field}._ref \`${row.ref}\` resolves to a non-\`${targetType}\` document.`,
        )
      }
      const resolved = await client.fetch<{ _id: string; ref: string | null }[]>(
        `*[_type == "article"]{_id, "ref": ${field}._ref} | order(_id asc)`,
      )
      for (const r of resolved) {
        if (r.ref !== null && !r.ref.startsWith(`${prefix}-`)) {
          mismatches.push(
            `\`${r._id}\`.${field}._ref \`${r.ref}\` does not use the deterministic \`${prefix}-<id>\` id form (PLAN.md §6.1).`,
          )
        }
      }
    }

    const stored = await client.fetch<SanityDoc[]>('*[_type == "article"]{...} | order(_id asc)', {})
    const storedById = new Map(stored.map((doc) => [doc._id, doc]))

    // --- fresh Strapi read: the authority for every value -----------------------
    const { entries } = await fetchCollection('articles', { populate: ['category', 'author', 'seo'] })

    const sourceTrue = entries.filter((e) => e.featured === true).length
    const sourceFalse = entries.filter(
      (e) => e.featured === false || e.featured === undefined || e.featured === null,
    ).length
    const sourceWithCategory = entries.filter((e) => e.category !== undefined && e.category !== null).length
    const sourceWithAuthor = entries.filter((e) => e.author !== undefined && e.author !== null).length
    const sourceWithSeo = entries.filter((e) => e.seo !== undefined && e.seo !== null).length
    const sourceWithContent = entries.filter(
      (e) => typeof e.content === 'string' && (e.content as string).trim() !== '',
    ).length

    if (withFeatured !== entries.length) {
      mismatches.push(
        `\`count(*[_type=="article" && defined(featured)])\` = ${withFeatured} but ${entries.length} source row(s) exist — \`featured: false\` was dropped instead of written (PLAN.md §5.6).`,
      )
    }
    if (featuredTrue !== sourceTrue) {
      mismatches.push(
        `\`count(*[_type=="article" && featured == true])\` = ${featuredTrue} but ${sourceTrue} Strapi row(s) have \`featured: true\`.`,
      )
    }
    if (featuredFalse !== sourceFalse) {
      mismatches.push(
        `\`count(*[_type=="article" && featured == false])\` = ${featuredFalse} but ${sourceFalse} Strapi row(s) have \`featured: false\`.`,
      )
    }
    if (withCategory !== sourceWithCategory) {
      mismatches.push(
        `\`count(*[_type=="article" && defined(category)])\` = ${withCategory} but ${sourceWithCategory} Strapi row(s) have a non-null \`category\`.`,
      )
    }
    if (withAuthor !== sourceWithAuthor) {
      mismatches.push(
        `\`count(*[_type=="article" && defined(author)])\` = ${withAuthor} but ${sourceWithAuthor} Strapi row(s) have a non-null \`author\`.`,
      )
    }
    if (withSeo !== sourceWithSeo) {
      mismatches.push(
        `\`count(*[_type=="article" && defined(seo)])\` = ${withSeo} but ${sourceWithSeo} Strapi row(s) have a non-null \`seo\` — null must be omitted (PLAN.md §3).`,
      )
    }
    if (withContent !== sourceWithContent) {
      mismatches.push(
        `\`count(*[_type=="article" && defined(content)])\` = ${withContent} but ${sourceWithContent} Strapi row(s) have non-empty \`content\`.`,
      )
    }

    // --- per-document: refs vs source ids, Portable Text survival + delta -------
    const catRoundTrip: string[] = []
    const authorRoundTrip: string[] = []
    const ptCounts: string[] = []
    const deltas: string[] = []
    let totalBlocks = 0
    let totalHeadings = 0
    let totalListItems = 0
    let totalStrong = 0
    let totalEm = 0
    let blocksWithoutKey = 0
    let worstDelta = 0

    for (const entry of entries) {
      const id = `article-${entry.id}`
      const doc = storedById.get(id)
      if (!doc) {
        mismatches.push(`\`${id}\` is missing from Sanity during the source comparison.`)
        continue
      }

      // slug value is a live URL — must match exactly (PLAN.md §5.2).
      const slug = doc.slug as { current?: string } | undefined
      if (typeof entry.slug === 'string' && slug?.current !== entry.slug) {
        mismatches.push(
          `\`${id}\`.slug.current is ${JSON.stringify(slug?.current)} but Strapi slug is ${JSON.stringify(entry.slug)} (PLAN.md §5.2).`,
        )
      }

      // category ref vs the source relation id.
      const srcCat = entry.category as Record<string, unknown> | null | undefined
      const storedCat = doc.category as { _ref?: string } | undefined
      if (srcCat === null || srcCat === undefined) {
        if (storedCat !== undefined) {
          mismatches.push(`\`${id}\`.category: Strapi relation is null yet Sanity stored ${JSON.stringify(storedCat)}.`)
        }
        catRoundTrip.push(`\`${id}\` (no category)`)
      } else {
        const expected = `category-${srcCat.id}`
        if (storedCat?._ref !== expected) {
          mismatches.push(
            `\`${id}\`.category._ref is ${JSON.stringify(storedCat?._ref)} but Strapi relation id ${JSON.stringify(srcCat.id)} implies ${JSON.stringify(expected)}.`,
          )
        }
        catRoundTrip.push(`\`${id}\` → \`${expected}\``)
      }

      // author ref vs the source relation id.
      const srcAuthor = entry.author as Record<string, unknown> | null | undefined
      const storedAuthor = doc.author as { _ref?: string } | undefined
      if (srcAuthor === null || srcAuthor === undefined) {
        if (storedAuthor !== undefined) {
          mismatches.push(`\`${id}\`.author: Strapi relation is null yet Sanity stored ${JSON.stringify(storedAuthor)}.`)
        }
        authorRoundTrip.push(`\`${id}\` (no author)`)
      } else {
        const expected = `author-${srcAuthor.id}`
        if (storedAuthor?._ref !== expected) {
          mismatches.push(
            `\`${id}\`.author._ref is ${JSON.stringify(storedAuthor?._ref)} but Strapi relation id ${JSON.stringify(srcAuthor.id)} implies ${JSON.stringify(expected)}.`,
          )
        }
        authorRoundTrip.push(`\`${id}\` → \`${expected}\``)
      }

      // publishedDate copied verbatim (PLAN.md §5.5).
      if (typeof entry.publishedDate === 'string' && doc.publishedDate !== entry.publishedDate) {
        mismatches.push(
          `\`${id}\`.publishedDate is ${JSON.stringify(doc.publishedDate)} but Strapi holds ${JSON.stringify(entry.publishedDate)} — dates must be copied verbatim (PLAN.md §5.5).`,
        )
      }

      // Portable Text survival.
      const blocks = doc.content
      if (!Array.isArray(blocks) || blocks.length === 0) {
        const src = typeof entry.content === 'string' ? entry.content.trim() : ''
        if (src !== '') {
          mismatches.push(`\`${id}\`.content is empty in Sanity but Strapi has ${src.length} chars of Markdown.`)
        }
        ptCounts.push(`\`${id}\`: blocks=0`)
        continue
      }
      let headings = 0
      let listItems = 0
      let strong = 0
      let em = 0
      for (const b of blocks) {
        const block = b as Record<string, unknown>
        totalBlocks += 1
        if (typeof block._key !== 'string' || block._key === '') blocksWithoutKey += 1
        const style = block.style
        if (style === 'h2' || style === 'h3' || style === 'h4') headings += 1
        if (typeof block.listItem === 'string') listItems += 1
        for (const c of (block.children as Record<string, unknown>[] | undefined) ?? []) {
          const marks = (c.marks as string[] | undefined) ?? []
          if (marks.includes('strong')) strong += 1
          if (marks.includes('em')) em += 1
        }
      }
      totalHeadings += headings
      totalListItems += listItems
      totalStrong += strong
      totalEm += em
      ptCounts.push(
        `\`${id}\`: blocks=${blocks.length}, headings=${headings}, listItems=${listItems}, strong=${strong}, em=${em}`,
      )

      // Content-preservation delta: source plain text vs flattened Portable Text.
      if (typeof entry.content === 'string' && entry.content.trim() !== '') {
        const srcPlain = markdownToPlainText(entry.content)
        const ptPlain = flattenPortableText(blocks)
        const delta = srcPlain.length === 0 ? 0 : (Math.abs(srcPlain.length - ptPlain.length) / srcPlain.length) * 100
        worstDelta = Math.max(worstDelta, delta)
        deltas.push(`\`${id}\`: src=${srcPlain.length} pt=${ptPlain.length} Δ=${delta.toFixed(2)}%`)
        // PLAN.md §5.1 — a delta beyond ~15% means formatting/content was lost.
        if (delta > 15) {
          mismatches.push(
            `\`${id}\`.content: plain-text delta ${delta.toFixed(2)}% exceeds 15% — content may have been lost in Markdown→Portable Text (PLAN.md §5.1).`,
          )
        }
      }
    }

    if (blocksWithoutKey > 0) {
      mismatches.push(`${blocksWithoutKey} Portable Text block(s) across all articles have no \`_key\`.`)
    }

    // --- previously migrated types must be untouched ----------------------------
    const [categories, authors, services, projects, jobs, testimonials, faqItems] = await Promise.all([
      client.fetch<number>('count(*[_type == "category"])'),
      client.fetch<number>('count(*[_type == "author"])'),
      client.fetch<number>('count(*[_type == "service"])'),
      client.fetch<number>('count(*[_type == "project"])'),
      client.fetch<number>('count(*[_type == "job"])'),
      client.fetch<number>('count(*[_type == "testimonial"])'),
      client.fetch<number>('count(*[_type == "faqItem"])'),
    ])
    if (
      categories !== 4 ||
      authors !== 4 ||
      services !== 4 ||
      projects !== 8 ||
      jobs !== 8 ||
      testimonials !== 8 ||
      faqItems !== 12
    ) {
      mismatches.push(
        `Previously migrated counts changed: category=${categories}, author=${authors}, service=${services}, project=${projects}, job=${jobs}, testimonial=${testimonials}, faqItem=${faqItems} (expected 4/4/4/8/8/8/12).`,
      )
    }

    notes.push(`\`count(*[_type=="article"])\` = **${total}**.`)
    notes.push(
      `**\`category\` references all resolve (PLAN.md §6.2/§6.3):** \`count(*[_type=="article" && defined(category)])\` = **${withCategory}** (source: ${sourceWithCategory}); 0 dangling, 0 non-\`category\`. Round-trip vs Strapi relation id: ${catRoundTrip.join('; ')}.`,
    )
    notes.push(
      `**\`author\` references all resolve (PLAN.md §6.2/§6.3):** \`count(*[_type=="article" && defined(author)])\` = **${withAuthor}** (source: ${sourceWithAuthor}); 0 dangling, 0 non-\`author\`. Round-trip vs Strapi relation id: ${authorRoundTrip.join('; ')}.`,
    )
    notes.push(
      `**\`featured: false\` is WRITTEN, not omitted (PLAN.md §5.6):** \`count(*[_type=="article" && defined(featured)])\` = **${withFeatured}**. Breakdown: \`featured == true\` = **${featuredTrue}** (source: ${sourceTrue}), \`featured == false\` = **${featuredFalse}** (source: ${sourceFalse}).`,
    )
    notes.push(
      `**\`seo\` unset on all documents — faithful:** \`count(*[_type=="article" && defined(seo)])\` = **${withSeo}**; every source row has \`seo: null\`, so the key is omitted rather than written as \`null\`/\`{}\`.`,
    )
    notes.push(
      `**Markdown → Portable Text (PLAN.md §5.1):** ${withContent}/${entries.length} article(s) carry non-empty \`content\`; ${totalBlocks} block(s) total, ${blocksWithoutKey} without a \`_key\`. Marks/styles surviving: ${totalHeadings} heading block(s) (h2–h4), ${totalListItems} list item(s) (bullet+number), ${totalStrong} strong span(s), ${totalEm} emphasis span(s). Per-article: ${ptCounts.join('; ')}.`,
    )
    notes.push(
      `**Content preservation:** worst plain-text delta (source Markdown stripped vs flattened Portable Text) = **${worstDelta.toFixed(2)}%** (threshold 15%). Per-article: ${deltas.join('; ')}.`,
    )
    notes.push(
      `**Note — source has \`*italic*\` emphasis** (articles 2, 4, 6), beyond the "headings/bold/lists" audit summary; \`em\` is an allowed \`blockContent\` decorator, so it is preserved rather than dropped.`,
    )
    notes.push(
      `**Field guards:** ${
        fieldWarnings.length === 0
          ? 'never triggered — every source row carried a real boolean `featured`; nothing was coerced.'
          : `triggered ${fieldWarnings.length} time(s): ${fieldWarnings.join(' ')}`
      }`,
    )
    notes.push(`\`count(*[_type=="article" && _id in path("drafts.**")])\` = ${draftIds}.`)
    notes.push(
      `Previously migrated types re-checked and unchanged: \`category\` = ${categories}, \`author\` = ${authors}, \`service\` = ${services}, \`project\` = ${projects}, \`job\` = ${jobs}, \`testimonial\` = ${testimonials}, \`faqItem\` = ${faqItems}.`,
    )

    return { mismatches, notes }
  },
}

export default article
