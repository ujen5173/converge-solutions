import { createClient, type SanityClient } from '@sanity/client'
import { requireEnv } from './env'

export const SANITY_API_VERSION = '2021-06-07'

let cached: SanityClient | null = null

/** Write-capable client. `useCdn: false` — migration must read live, not cached. */
export function getSanityClient(): SanityClient {
  if (cached) return cached
  cached = createClient({
    projectId: requireEnv('SANITY_STUDIO_PROJECT_ID'),
    dataset: requireEnv('SANITY_STUDIO_DATASET'),
    apiVersion: SANITY_API_VERSION,
    token: requireEnv('SANITY_WRITE_TOKEN'),
    useCdn: false,
  })
  return cached
}

export interface SanityDoc {
  _id: string
  _type: string
  [field: string]: unknown
}

/**
 * createOrReplace every doc in one transaction, so a run is idempotent and
 * a partial write cannot leave half a type behind.
 */
export async function replaceAll(docs: SanityDoc[]): Promise<void> {
  if (docs.length === 0) return
  const client = getSanityClient()
  const tx = client.transaction()
  for (const doc of docs) tx.createOrReplace(doc)
  await tx.commit({ visibility: 'sync' })
}

/** `count(*[_type == $type])` — used for read-back verification. */
export async function countOfType(type: string): Promise<number> {
  const client = getSanityClient()
  return client.fetch<number>('count(*[_type == $type])', { type })
}
