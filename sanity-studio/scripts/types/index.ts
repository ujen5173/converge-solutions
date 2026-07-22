import type { TypeMigration } from '../lib/migration'
import author from './author'
import category from './category'
import faqItem from './faqItem'
import job from './job'
import service from './service'
import testimonial from './testimonial'

/**
 * Registry of migratable types. Add one entry per type — the runner needs no changes.
 * Migrate in PLAN.md §9 dependency order: leaves first, then dependents.
 */
export const migrations: Record<string, TypeMigration> = {
  category,
  author,
  service,
  job,
  testimonial,
  faqItem,
}

export const migrationNames = Object.keys(migrations)
