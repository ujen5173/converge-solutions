/**
 * Strapi → Sanity content migration runner.
 *
 *   npx tsx scripts/migrate.ts <type> [--dry-run]
 *
 * One content type per run (PLAN.md §9). Reads Strapi over REST, maps via the
 * per-type module in scripts/types/, writes to Sanity with createOrReplace
 * (idempotent, published ids only — no `drafts.*`), reads back to verify, and
 * APPENDS a report block to the repo-root MIGRATION_LOG.md.
 */
import { appendTypeReport, MIGRATION_LOG_PATH, type IdMappingRow } from './lib/log'
import { sanityIdFor, stableStringify, type TypeMigration } from './lib/migration'
import { countOfType, getSanityClient, replaceAll, type SanityDoc } from './lib/sanity'
import { fetchCollection, fetchSingle, type StrapiEntry } from './lib/strapi'
import { migrationNames, migrations } from './types/index'

function usage(): never {
  console.error(`Usage: npx tsx scripts/migrate.ts <type> [--dry-run]

Available types: ${migrationNames.join(', ')}`)
  process.exit(1)
}

async function run(migration: TypeMigration, dryRun: boolean): Promise<number> {
  const { type, source } = migration

  console.log(`\n=== migrate: ${type} (source: /api/${source}) ===`)
  if (dryRun) console.log('(dry run — nothing will be written to Sanity)')

  // 1. Read from Strapi. A single type returns one OBJECT (fetchSingle → treat as a
  //    one-element set); a collection pages until `meta.pagination` is exhausted.
  let entries: StrapiEntry[]
  let reportedTotal: number
  let pagesFetched: number
  if (migration.single) {
    const data = await fetchSingle(source, { populate: migration.populate })
    entries = data ? [data] : []
    reportedTotal = entries.length
    pagesFetched = 1
    console.log(`Strapi: fetched single type /api/${source} → ${entries.length} document(s).`)
  } else {
    ;({ entries, reportedTotal, pagesFetched } = await fetchCollection(source, {
      populate: migration.populate,
    }))
    console.log(
      `Strapi: fetched ${entries.length} entries over ${pagesFetched} page(s); meta.pagination.total = ${reportedTotal}`,
    )
  }

  const errors: string[] = []
  const mismatches: string[] = []
  const notes: string[] = []

  if (entries.length !== reportedTotal) {
    mismatches.push(
      `Strapi returned ${entries.length} entries but reported \`meta.pagination.total\` = ${reportedTotal} — pagination may have missed rows.`,
    )
  }

  // 2. Map. A single bad document is logged and skipped; the run continues.
  const mapped: SanityDoc[] = []
  const idMappings: IdMappingRow[] = []

  for (const entry of entries) {
    const expectedId = sanityIdFor(migration, entry)
    try {
      const doc = migration.map(entry)
      if (doc._id !== expectedId) {
        mismatches.push(
          `Mapper produced \`_id\` \`${doc._id}\` for Strapi id ${entry.id}; expected \`${expectedId}\`.`,
        )
      }
      if (doc._id.startsWith('drafts.')) {
        throw new Error(`refusing to write a draft id: ${doc._id} (PLAN.md §8.2)`)
      }
      mapped.push(doc)
      idMappings.push({
        strapiId: entry.id,
        strapiDocumentId: entry.documentId,
        sanityId: doc._id,
        label: migration.label?.(entry),
      })
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      errors.push(`Strapi id ${entry.id} (\`${expectedId}\`) failed to map: ${message}`)
      console.error(`  ! skipping Strapi id ${entry.id}: ${message}`)
    }
  }

  console.log(`Mapped ${mapped.length}/${entries.length} entries (${errors.length} failed).`)

  if (dryRun) {
    console.log(JSON.stringify(mapped, null, 2))
    return 0
  }

  // 3. Write — one transaction, createOrReplace, published ids only.
  try {
    await replaceAll(mapped)
    console.log(`Sanity: committed ${mapped.length} createOrReplace mutation(s).`)
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    errors.push(`Transaction commit failed: ${message}`)
    console.error(`  ! commit failed: ${message}`)
  }

  // 4. Read back and verify.
  const client = getSanityClient()
  const targetCount = await countOfType(type)
  console.log(`Sanity: count(*[_type=="${type}"]) = ${targetCount}`)

  if (targetCount !== entries.length) {
    mismatches.push(
      `Target count ${targetCount} != source count ${entries.length} for \`${type}\`.`,
    )
  }

  const fetched = await client.fetch<SanityDoc[]>(
    '*[_type == $type]{...} | order(_id asc)',
    { type },
  )

  const fetchedById = new Map(fetched.map((doc) => [doc._id, doc]))
  for (const doc of mapped) {
    const live = fetchedById.get(doc._id)
    if (!live) {
      mismatches.push(`\`${doc._id}\` was written but is not readable back from Sanity.`)
      continue
    }
    // Generic field-by-field check against what the mapper intended.
    // `stableStringify` ignores object KEY order (Sanity re-orders keys on read) but
    // still compares array ELEMENT order strictly — that order is content.
    for (const [key, value] of Object.entries(doc)) {
      if (key === '_id' || key === '_type') continue
      const liveValue = live[key]
      if (stableStringify(liveValue) !== stableStringify(value)) {
        mismatches.push(
          `\`${doc._id}\`.${key}: expected ${stableStringify(value)}, read back ${stableStringify(liveValue)}`,
        )
      }
    }
    if (migration.spotCheck) mismatches.push(...migration.spotCheck(live, doc))
  }

  const mappedIds = new Set(mapped.map((doc) => doc._id))
  for (const extra of fetched) {
    if (!mappedIds.has(extra._id)) {
      mismatches.push(
        `\`${extra._id}\` exists in Sanity as \`${type}\` but was not produced by this run (stale or orphaned).`,
      )
    }
  }

  notes.push(
    `Written with \`createOrReplace\` in a single transaction — re-running converges rather than duplicating.`,
  )
  notes.push(`All ids are published (no \`drafts.*\` prefix), per PLAN.md §8.2.`)

  // Per-type aggregate assertions (fields that must not exist, reference integrity, …).
  if (migration.verify) {
    try {
      const extra = await migration.verify(client)
      for (const m of extra.mismatches ?? []) mismatches.push(m)
      for (const n of extra.notes ?? []) notes.push(n)
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      errors.push(`Post-write \`verify\` hook failed: ${message}`)
      console.error(`  ! verify hook failed: ${message}`)
    }
  }

  // 5. Append the report.
  appendTypeReport({
    type,
    source,
    sourceCount: entries.length,
    targetCount,
    mismatches,
    errors,
    idMappings,
    notes,
    labelHeading: migration.labelHeading,
  })
  console.log(`Appended report for \`${type}\` to ${MIGRATION_LOG_PATH}`)

  const pass = mismatches.length === 0 && errors.length === 0 && targetCount === entries.length
  console.log(pass ? `\nRESULT: PASS` : `\nRESULT: FAIL`)
  if (!pass) {
    for (const m of mismatches) console.error(`  mismatch: ${m}`)
    for (const e of errors) console.error(`  error: ${e}`)
  }
  return pass ? 0 : 1
}

async function main(): Promise<void> {
  const args = process.argv.slice(2)
  const dryRun = args.includes('--dry-run')
  const name = args.find((arg) => !arg.startsWith('--'))
  if (!name) usage()

  const migration = migrations[name]
  if (!migration) {
    console.error(`Unknown type '${name}'.`)
    usage()
  }

  process.exit(await run(migration, dryRun))
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
