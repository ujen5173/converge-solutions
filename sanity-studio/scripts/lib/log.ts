import fs from 'node:fs'
import path from 'node:path'
import { REPO_ROOT } from './env'

export const MIGRATION_LOG_PATH = path.join(REPO_ROOT, 'MIGRATION_LOG.md')

export interface IdMappingRow {
  strapiId: number
  strapiDocumentId?: string
  sanityId: string
  /** Free-form third column — usually the slug or title. */
  label?: string
}

export interface TypeReport {
  /** Sanity `_type`, e.g. 'category'. */
  type: string
  /** Strapi plural API id, e.g. 'categories'. */
  source: string
  sourceCount: number
  targetCount: number
  mismatches: string[]
  errors: string[]
  idMappings: IdMappingRow[]
  /** Extra free-form lines appended under a "Notes" heading. */
  notes?: string[]
  /** Label for the third mapping column. Defaults to 'slug'. */
  labelHeading?: string
}

function renderReport(report: TypeReport): string {
  const {
    type,
    source,
    sourceCount,
    targetCount,
    mismatches,
    errors,
    idMappings,
    notes = [],
    labelHeading = 'slug',
  } = report

  const pass = sourceCount === targetCount && mismatches.length === 0 && errors.length === 0
  const lines: string[] = []

  lines.push('')
  lines.push('---')
  lines.push('')
  lines.push(`## Phase 2 — \`${type}\` (agent: content-migrator)`)
  lines.push('')
  lines.push(`**Date:** ${new Date().toISOString().slice(0, 10)}`)
  lines.push(`**Source:** \`GET /api/${source}\``)
  lines.push(`**Result: ${pass ? 'PASS' : 'FAIL'}**`)
  lines.push('')
  lines.push('| Metric | Value |')
  lines.push('| --- | --- |')
  lines.push(`| Source count (Strapi) | **${sourceCount}** |`)
  lines.push(`| Target count (Sanity \`count(*[_type=="${type}"])\`) | **${targetCount}** |`)
  lines.push(`| Mismatches | ${mismatches.length} |`)
  lines.push(`| Errors | ${errors.length} |`)
  lines.push('')

  lines.push('### `_id` mapping')
  lines.push('')
  lines.push(`| Strapi \`id\` | Strapi \`documentId\` | Sanity \`_id\` | ${labelHeading} |`)
  lines.push('| --- | --- | --- | --- |')
  for (const row of idMappings) {
    lines.push(
      `| ${row.strapiId} | \`${row.strapiDocumentId ?? '—'}\` | \`${row.sanityId}\` | ${
        row.label ? `\`${row.label}\`` : '—'
      } |`,
    )
  }
  lines.push('')

  lines.push('### Mismatches')
  lines.push('')
  if (mismatches.length === 0) lines.push('None.')
  else for (const m of mismatches) lines.push(`- ${m}`)
  lines.push('')

  lines.push('### Errors')
  lines.push('')
  if (errors.length === 0) lines.push('None.')
  else for (const e of errors) lines.push(`- ${e}`)
  lines.push('')

  if (notes.length > 0) {
    lines.push('### Notes')
    lines.push('')
    for (const n of notes) lines.push(`- ${n}`)
    lines.push('')
  }

  return lines.join('\n')
}

/** APPEND a per-type report block to the repo-root MIGRATION_LOG.md. Never overwrites. */
export function appendTypeReport(report: TypeReport): void {
  const block = renderReport(report)
  const existing = fs.existsSync(MIGRATION_LOG_PATH)
    ? fs.readFileSync(MIGRATION_LOG_PATH, 'utf8')
    : ''
  const separator = existing.endsWith('\n') || existing === '' ? '' : '\n'
  fs.appendFileSync(MIGRATION_LOG_PATH, `${separator}${block}`, 'utf8')
}
