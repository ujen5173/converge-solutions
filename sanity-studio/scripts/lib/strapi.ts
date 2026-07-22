import { STRAPI_API_TOKEN, STRAPI_API_URL } from './env'

/**
 * Strapi 5 flattens responses: every entry carries its fields at the top level
 * (no `attributes` wrapper) plus both `id` (numeric) and `documentId` (string).
 * PLAN.md §6.1 — the numeric `id` is what feeds Sanity `_id`s.
 */
export interface StrapiEntry {
  id: number
  documentId: string
  createdAt?: string
  updatedAt?: string
  publishedAt?: string | null
  [field: string]: unknown
}

interface StrapiListResponse {
  data: StrapiEntry[]
  meta?: {
    pagination?: {
      page: number
      pageSize: number
      pageCount: number
      total: number
    }
  }
}

export interface FetchCollectionOptions {
  /** Relation/component paths to populate, e.g. ['category', 'author']. */
  populate?: string[]
  /** Entries per request. Strapi caps this at 100 by default. */
  pageSize?: number
}

export interface FetchCollectionResult {
  entries: StrapiEntry[]
  /** `meta.pagination.total` reported by Strapi on the first page. */
  reportedTotal: number
  pagesFetched: number
}

function buildQuery(page: number, pageSize: number, populate: string[]): string {
  const params = new URLSearchParams()
  params.set('pagination[page]', String(page))
  params.set('pagination[pageSize]', String(pageSize))
  for (const field of populate) params.set(`populate[${field}]`, 'true')
  // Strapi's qs parser accepts the literal bracket form; keep it readable in logs.
  return params.toString().replace(/%5B/g, '[').replace(/%5D/g, ']')
}

/**
 * Fetch every entry of a Strapi collection, paging until `meta.pagination` is
 * exhausted. Never assumes a single page.
 *
 * @param collection plural API id, e.g. 'categories'
 */
export async function fetchCollection(
  collection: string,
  options: FetchCollectionOptions = {},
): Promise<FetchCollectionResult> {
  const pageSize = options.pageSize ?? 100
  const populate = options.populate ?? []

  const headers: Record<string, string> = { Accept: 'application/json' }
  if (STRAPI_API_TOKEN) headers.Authorization = `Bearer ${STRAPI_API_TOKEN}`

  const entries: StrapiEntry[] = []
  let page = 1
  let pageCount = 1
  let reportedTotal = 0

  do {
    const url = `${STRAPI_API_URL}/${collection}?${buildQuery(page, pageSize, populate)}`
    const res = await fetch(url, { headers })
    if (!res.ok) {
      const body = await res.text().catch(() => '')
      throw new Error(
        `Strapi GET ${url} → ${res.status} ${res.statusText}${body ? ` — ${body.slice(0, 400)}` : ''}`,
      )
    }

    const json = (await res.json()) as StrapiListResponse
    if (!Array.isArray(json.data)) {
      throw new Error(`Strapi GET ${url} → unexpected shape: 'data' is not an array`)
    }

    entries.push(...json.data)

    const pagination = json.meta?.pagination
    if (page === 1) reportedTotal = pagination?.total ?? json.data.length
    pageCount = pagination?.pageCount ?? 1
    page += 1
  } while (page <= pageCount)

  return { entries, reportedTotal, pagesFetched: page - 1 }
}

/** Fetch a Strapi single type (returns one object, not an array). */
export async function fetchSingle(
  singleType: string,
  options: Omit<FetchCollectionOptions, 'pageSize'> = {},
): Promise<StrapiEntry | null> {
  const populate = options.populate ?? []
  const params = new URLSearchParams()
  for (const field of populate) params.set(`populate[${field}]`, 'true')
  const qs = params.toString().replace(/%5B/g, '[').replace(/%5D/g, ']')

  const headers: Record<string, string> = { Accept: 'application/json' }
  if (STRAPI_API_TOKEN) headers.Authorization = `Bearer ${STRAPI_API_TOKEN}`

  const url = `${STRAPI_API_URL}/${singleType}${qs ? `?${qs}` : ''}`
  const res = await fetch(url, { headers })
  if (!res.ok) {
    const body = await res.text().catch(() => '')
    throw new Error(
      `Strapi GET ${url} → ${res.status} ${res.statusText}${body ? ` — ${body.slice(0, 400)}` : ''}`,
    )
  }
  const json = (await res.json()) as { data: StrapiEntry | null }
  return json.data ?? null
}
