import { getBlockContentFeatures, htmlToBlocks } from '@portabletext/block-tools'
import { Schema } from '@sanity/schema'
import { JSDOM } from 'jsdom'
import { marked } from 'marked'
import blockContentType from '../../schemas/objects/blockContent'

/**
 * Markdown (Strapi 5 classic `richtext`) → Portable Text — PLAN.md §5.1.
 *
 * Used by `article.content` (and later `privacyPolicy.content` /
 * `termsOfService.content`). Pipeline, exactly as PLAN.md §5.1 prescribes:
 *
 *   markdown string → marked() → HTML → htmlToBlocks(html, blockContentSchema, {parseHtml})
 *
 * `htmlToBlocks` is compiled against the ACTUAL `blockContent` schema type
 * (schemas/objects/blockContent.ts), so any mark/style/list the schema does not
 * declare is refused rather than silently invented — and `getBlockContentFeatures`
 * lets us validate the output against that same schema so nothing is lost quietly.
 *
 * **Determinism / idempotency.** `keyGenerator` is a per-document monotonic counter
 * (`<docId>-<n>`), not a random key, so the same Markdown always yields the same
 * `_key`s. Combined with the deterministic `_id` and `createOrReplace`, a re-run
 * converges instead of churning keys (PLAN.md §5.4/§6.1).
 *
 * **Fail loudly (PLAN.md §5.1).** An inline image `![alt](src)` cannot be represented
 * by `blockContent` (no image member) and must never be dropped silently — it throws.
 * The post-conversion validation likewise throws on an empty result, a missing `_key`,
 * or any style/list/decorator outside the compiled schema.
 */

export interface PortableTextSpan {
  _type: 'span'
  _key: string
  text: string
  marks: string[]
}

export interface PortableTextBlock {
  _type: 'block'
  _key: string
  style: string
  children: PortableTextSpan[]
  markDefs: Array<{ _type: string; _key: string; [field: string]: unknown }>
  listItem?: string
  level?: number
}

interface CompiledBlockContent {
  schema: ReturnType<ReturnType<typeof Schema.compile>['get']>
  styles: Set<string>
  decorators: Set<string>
  lists: Set<string>
  annotations: Set<string>
}

/** Pull the `.value` off each titled-list entry, discarding any without one. */
function values(list: ReadonlyArray<{ value?: string }>): Set<string> {
  return new Set(list.map((item) => item.value).filter((v): v is string => typeof v === 'string'))
}

// Compiled once, lazily — compiling pulls in `sanity`, so keep it off the import path.
let compiled: CompiledBlockContent | null = null

function schema(): CompiledBlockContent {
  if (compiled) return compiled
  const compiledSchema = Schema.compile({ name: 'migration', types: [blockContentType] })
  const blockContentSchema = compiledSchema.get('blockContent')
  const features = getBlockContentFeatures(blockContentSchema)
  compiled = {
    schema: blockContentSchema,
    styles: values(features.styles),
    decorators: values(features.decorators),
    lists: values(features.lists),
    annotations: values(features.annotations),
  }
  return compiled
}

const IMAGE_MARKDOWN = /!\[[^\]]*\]\([^)]*\)/

/** Convert one Markdown string to validated Portable Text blocks. Throws on loss. */
export function markdownToPortableText(markdown: string, docId: string): PortableTextBlock[] {
  if (typeof markdown !== 'string') {
    throw new Error(`${docId}: content must be a Markdown string but was ${JSON.stringify(markdown)}`)
  }

  // PLAN.md §5.1 — never drop an embedded image silently.
  if (IMAGE_MARKDOWN.test(markdown)) {
    throw new Error(
      `${docId}: content contains an inline image (![...](...)), which \`blockContent\` cannot represent — refusing to drop it silently (PLAN.md §5.1).`,
    )
  }

  const { schema: blockContentSchema, styles, decorators, lists, annotations } = schema()

  const html = marked.parse(markdown, { async: false, gfm: true }) as string

  let counter = 0
  const keyGenerator = () => `${docId}-${counter++}`

  const raw = htmlToBlocks(html, blockContentSchema, {
    parseHtml: (h) => new JSDOM(h).window.document,
    keyGenerator,
  })

  // --- validate against the compiled schema; fail loudly on any anomaly --------
  if (markdown.trim() !== '' && raw.length === 0) {
    throw new Error(
      `${docId}: Markdown was non-empty but converted to zero blocks — content would be lost.`,
    )
  }

  const seenKeys = new Set<string>()
  const blocks: PortableTextBlock[] = []

  raw.forEach((node, index) => {
    const block = node as unknown as Record<string, unknown>

    if (block._type !== 'block') {
      // The schema declares no block/inline objects besides text blocks; anything
      // else means htmlToBlocks produced (or would have dropped) an unrepresentable node.
      throw new Error(
        `${docId}: content[${index}] is a \`${String(block._type)}\` object, not a text \`block\` — ` +
          `\`blockContent\` has no such member (PLAN.md §5.1).`,
      )
    }

    const key = block._key
    if (typeof key !== 'string' || key === '') {
      throw new Error(`${docId}: content[${index}] has no _key (${JSON.stringify(key)}).`)
    }
    if (seenKeys.has(key)) {
      throw new Error(`${docId}: content[${index}] duplicate _key '${key}'.`)
    }
    seenKeys.add(key)

    const style = typeof block.style === 'string' ? block.style : 'normal'
    if (!styles.has(style)) {
      throw new Error(
        `${docId}: content[${index}] style '${style}' is not in the blockContent schema (${[...styles].join(', ')}).`,
      )
    }

    const markDefsRaw = block.markDefs
    if (markDefsRaw !== undefined && !Array.isArray(markDefsRaw)) {
      throw new Error(`${docId}: content[${index}].markDefs is not an array.`)
    }
    const markDefs = (markDefsRaw ?? []) as Array<{ _type?: string; _key?: string }>
    const markDefKeys = new Set<string>()
    for (const def of markDefs) {
      if (!def || typeof def._key !== 'string') {
        throw new Error(`${docId}: content[${index}] has a markDef without a _key.`)
      }
      if (typeof def._type !== 'string' || !annotations.has(def._type)) {
        throw new Error(
          `${docId}: content[${index}] markDef _type '${String(def._type)}' is not an allowed annotation.`,
        )
      }
      markDefKeys.add(def._key)
    }

    const childrenRaw = block.children
    if (!Array.isArray(childrenRaw) || childrenRaw.length === 0) {
      throw new Error(`${docId}: content[${index}] has no children spans.`)
    }
    const children: PortableTextSpan[] = childrenRaw.map((c, ci) => {
      const span = c as Record<string, unknown>
      if (span._type !== 'span') {
        throw new Error(
          `${docId}: content[${index}].children[${ci}] is a '${String(span._type)}', not a span — ` +
            `inline objects are not part of blockContent (PLAN.md §5.1).`,
        )
      }
      const spanKey = span._key
      if (typeof spanKey !== 'string' || spanKey === '') {
        throw new Error(`${docId}: content[${index}].children[${ci}] has no _key.`)
      }
      const marksRaw = span.marks
      if (marksRaw !== undefined && !Array.isArray(marksRaw)) {
        throw new Error(`${docId}: content[${index}].children[${ci}].marks is not an array.`)
      }
      const marks = (marksRaw ?? []) as string[]
      for (const mark of marks) {
        if (!decorators.has(mark) && !markDefKeys.has(mark)) {
          throw new Error(
            `${docId}: content[${index}].children[${ci}] carries mark '${mark}', which is neither a ` +
              `schema decorator (${[...decorators].join(', ')}) nor a markDef on this block.`,
          )
        }
      }
      if (typeof span.text !== 'string') {
        throw new Error(`${docId}: content[${index}].children[${ci}].text is not a string.`)
      }
      return { _type: 'span', _key: spanKey, text: span.text, marks }
    })

    const out: PortableTextBlock = {
      _type: 'block',
      _key: key,
      style,
      children,
      markDefs: markDefs as PortableTextBlock['markDefs'],
    }

    const listItem = block.listItem
    if (listItem !== undefined) {
      if (typeof listItem !== 'string' || !lists.has(listItem)) {
        throw new Error(
          `${docId}: content[${index}] listItem '${String(listItem)}' is not in the blockContent schema (${[...lists].join(', ')}).`,
        )
      }
      out.listItem = listItem
      const level = block.level
      out.level = typeof level === 'number' && Number.isInteger(level) && level > 0 ? level : 1
    }

    blocks.push(out)
  })

  return blocks
}

/** Flatten Portable Text back to plain text (span concatenation) — for delta checks. */
export function flattenPortableText(blocks: unknown): string {
  if (!Array.isArray(blocks)) return ''
  const parts: string[] = []
  for (const b of blocks) {
    const block = b as Record<string, unknown>
    if (block?._type !== 'block' || !Array.isArray(block.children)) continue
    for (const c of block.children) {
      const span = c as Record<string, unknown>
      if (typeof span?.text === 'string') parts.push(span.text)
    }
  }
  return parts.join(' ').replace(/\s+/g, ' ').trim()
}

/** Strip Markdown markup to plain text — the honest baseline for the delta check. */
export function markdownToPlainText(markdown: string): string {
  let s = markdown
  s = s.replace(/^#{1,6}\s+/gm, '')
  s = s.replace(/^\s*\d+\.\s+/gm, '')
  s = s.replace(/^\s*[-*+]\s+/gm, '')
  s = s.replace(/\*\*([^*]+)\*\*/g, '$1')
  s = s.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1$2')
  s = s.replace(/^>\s?/gm, '')
  return s.replace(/\s+/g, ' ').trim()
}
