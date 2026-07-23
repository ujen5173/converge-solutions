import { compact, toSlug, type TypeMigration } from '../lib/migration'

/**
 * PLAN.md §3 — category
 *   name         → name  (string, direct)
 *   slug (uid)   → slug  ({_type:'slug', current})
 *   _id          → category-<strapi numeric id>
 */
const category: TypeMigration = {
  type: 'category',
  source: 'categories',
  idPrefix: 'category',

  map: (entry) => {
    const name = entry.name
    if (typeof name !== 'string' || name.trim() === '') {
      throw new Error(`category id=${entry.id}: 'name' is required but was ${JSON.stringify(name)}`)
    }
    const slug = toSlug(entry.slug)
    if (!slug) {
      throw new Error(
        `category id=${entry.id}: 'slug' is required but was ${JSON.stringify(entry.slug)}`,
      )
    }

    return compact({
      _id: `category-${entry.id}`,
      _type: 'category',
      name,
      slug,
    })
  },

  label: (entry) => (typeof entry.slug === 'string' ? entry.slug : undefined),
  labelHeading: 'slug',

  spotCheck: (fetched) => {
    const problems: string[] = []
    const slug = fetched.slug as { _type?: string; current?: string } | undefined
    if (!slug || typeof slug !== 'object') {
      problems.push(`\`${fetched._id}\`: slug is not an object (got ${JSON.stringify(slug)})`)
      return problems
    }
    if (slug._type !== 'slug') {
      problems.push(`\`${fetched._id}\`: slug._type is ${JSON.stringify(slug._type)}, expected 'slug'`)
    }
    if (typeof slug.current !== 'string' || slug.current === '') {
      problems.push(`\`${fetched._id}\`: slug.current is ${JSON.stringify(slug.current)}`)
    }
    if (typeof fetched.name !== 'string' || fetched.name === '') {
      problems.push(`\`${fetched._id}\`: name is ${JSON.stringify(fetched.name)}`)
    }
    return problems
  },
}

export default category
