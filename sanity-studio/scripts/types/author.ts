import { compact, type TypeMigration } from '../lib/migration'

/**
 * PLAN.md §3 — author
 *   name (string, required) → name
 *   role (string)           → role
 *   bio  (text)             → bio
 *   _id                     → author-<strapi numeric id>
 *
 * PLAN.md §7 — `userImage` is NEW in the Sanity schema and has no Strapi source.
 * It is deliberately OMITTED here: the key must not appear at all (not `null`,
 * not `{}`, not a placeholder asset) so editors populate it later and
 * `count(*[_type=="author" && defined(userImage)])` stays 0.
 *
 * Values are copied verbatim — no trimming or normalisation — so the read-back
 * comparison is an exact round-trip. (Strapi id 4 carries a trailing space in
 * `name`; that is source data, not a migration artefact.)
 */
const author: TypeMigration = {
  type: 'author',
  source: 'authors',
  idPrefix: 'author',

  map: (entry) => {
    const name = entry.name
    if (typeof name !== 'string' || name.trim() === '') {
      throw new Error(`author id=${entry.id}: 'name' is required but was ${JSON.stringify(name)}`)
    }

    const optionalString = (field: string): string | undefined => {
      const value = entry[field]
      if (value === undefined || value === null) return undefined
      if (typeof value !== 'string') {
        throw new Error(
          `author id=${entry.id}: '${field}' must be a string but was ${JSON.stringify(value)}`,
        )
      }
      return value === '' ? undefined : value
    }

    return compact({
      _id: `author-${entry.id}`,
      _type: 'author',
      name,
      role: optionalString('role'),
      bio: optionalString('bio'),
      // userImage: intentionally absent — see the note above.
    })
  },

  label: (entry) => (typeof entry.name === 'string' ? entry.name : undefined),
  labelHeading: 'name',

  spotCheck: (fetched) => {
    const problems: string[] = []

    if (typeof fetched.name !== 'string' || fetched.name === '') {
      problems.push(`\`${fetched._id}\`: name is ${JSON.stringify(fetched.name)}`)
    }
    for (const field of ['role', 'bio'] as const) {
      const value = fetched[field]
      if (value !== undefined && typeof value !== 'string') {
        problems.push(`\`${fetched._id}\`: ${field} is ${JSON.stringify(value)}, expected a string`)
      }
    }

    // Hard requirement (PLAN.md §7): the key must not exist on the stored doc.
    if ('userImage' in fetched) {
      problems.push(
        `\`${fetched._id}\`: userImage is defined (${JSON.stringify(
          fetched.userImage,
        )}) — it must be left unset for editors to populate.`,
      )
    }

    return problems
  },

  /**
   * Aggregate assertions a per-document diff cannot make: a field that must
   * NOT exist is invisible to a comparison against what the mapper produced.
   */
  verify: async (client) => {
    const [withUserImage, draftIds] = await Promise.all([
      client.fetch<number>('count(*[_type == "author" && defined(userImage)])'),
      client.fetch<number>('count(*[_type == "author" && _id in path("drafts.**")])'),
    ])

    const mismatches: string[] = []
    if (withUserImage !== 0) {
      mismatches.push(
        `${withUserImage} \`author\` document(s) have \`userImage\` defined — PLAN.md §7 requires it left unset for editors.`,
      )
    }
    if (draftIds !== 0) {
      mismatches.push(`${draftIds} \`author\` document(s) carry a \`drafts.*\` id — PLAN.md §8.2.`)
    }

    return {
      mismatches,
      notes: [
        `\`count(*[_type=="author" && defined(userImage)])\` = **${withUserImage}** — the new \`userImage\` field (PLAN.md §7) is unset on every migrated author; the key is omitted entirely, not written as \`null\` or an empty object. Editors populate it later.`,
        `\`count(*[_type=="author" && _id in path("drafts.**")])\` = ${draftIds}.`,
      ],
    }
  },
}

export default author
