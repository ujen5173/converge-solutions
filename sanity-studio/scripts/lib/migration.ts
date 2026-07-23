import type { SanityClient } from '@sanity/client'
import type { StrapiEntry } from './strapi'
import type { SanityDoc } from './sanity'

/**
 * The contract every per-type mapper implements. Adding a new type to the
 * migration should mean writing one of these — not touching the runner.
 */
export interface TypeMigration {
  /** Sanity `_type`. */
  type: string
  /** Strapi plural API id, e.g. 'categories'. */
  source: string
  /** Strapi relation/component fields to populate (Strapi 5 populates nothing by default). */
  populate?: string[]
  /** Deterministic `_id` prefix — PLAN.md §6.1. `_id` = `${idPrefix}-${strapiNumericId}`. */
  idPrefix: string
  /**
   * Strapi SINGLE type (PLAN.md §1.1). Its REST response `data` is one OBJECT, not an
   * array — the runner fetches it with `fetchSingle` and treats it as a one-element set.
   */
  single?: boolean
  /**
   * Fixed `_id` for a singleton (PLAN.md §2.2 line 250 / §3). A singleton uses a bare,
   * hardcoded id (e.g. `global`, not `global-1`), because nothing references it; the
   * `${idPrefix}-${id}` convention exists only so references resolve. Overrides `sanityIdFor`.
   */
  fixedId?: string
  /** Map one Strapi entry to one Sanity document. Throw to fail just this document. */
  map: (entry: StrapiEntry) => SanityDoc
  /** Third column of the `_id` mapping table in MIGRATION_LOG.md. */
  label?: (entry: StrapiEntry) => string | undefined
  /** Heading for that column. Defaults to 'slug'. */
  labelHeading?: string
  /**
   * Optional per-type assertions on a document read back from Sanity.
   * Return a list of human-readable mismatch strings (empty = OK).
   */
  spotCheck?: (fetched: SanityDoc, mapped: SanityDoc) => string[]
  /**
   * Optional whole-type assertions run against live Sanity after the write —
   * for things a per-document diff cannot see (aggregate counts, fields that
   * must NOT exist, reference integrity). Returned `notes` are written into the
   * MIGRATION_LOG.md report; returned `mismatches` fail the run.
   */
  verify?: (client: SanityClient) => Promise<{ notes?: string[]; mismatches?: string[] }>
}

/** `_id` for a Strapi entry under this migration. Singletons use their fixed `_id`. */
export function sanityIdFor(migration: TypeMigration, entry: StrapiEntry): string {
  if (migration.fixedId) return migration.fixedId
  return `${migration.idPrefix}-${entry.id}`
}

/** `{_type:'slug', current: ...}` from a Strapi `uid` string — PLAN.md §5.2. */
export function toSlug(value: unknown): { _type: 'slug'; current: string } | undefined {
  if (typeof value !== 'string' || value.length === 0) return undefined
  return { _type: 'slug', current: value }
}

/**
 * `JSON.stringify` with OBJECT keys sorted — used by the read-back diff.
 *
 * Sanity returns object fields in its own (alphabetical, `_`-prefixed first) order,
 * which is not the order a mapper wrote them in. A plain `JSON.stringify` comparison
 * therefore reports a mismatch for documents whose values are byte-identical — first
 * hit by `service`, whose component arrays contain multi-field objects.
 *
 * ARRAY order is deliberately preserved: element order is meaningful content
 * (PLAN.md §5.4 — `processSteps`, `offerings`) and must still compare strictly.
 */
export function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`
  if (value !== null && typeof value === 'object') {
    const obj = value as Record<string, unknown>
    const keys = Object.keys(obj)
      .filter((key) => obj[key] !== undefined)
      .sort()
    return `{${keys.map((key) => `${JSON.stringify(key)}:${stableStringify(obj[key])}`).join(',')}}`
  }
  return JSON.stringify(value) ?? 'null'
}

/** Drop keys whose value is `undefined`, so they are omitted rather than nulled. */
export function compact<T extends Record<string, unknown>>(obj: T): T {
  for (const key of Object.keys(obj)) {
    if (obj[key] === undefined) delete obj[key]
  }
  return obj
}
