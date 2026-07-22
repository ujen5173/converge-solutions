import type { TypeMigration } from '../lib/migration'
import category from './category'

/**
 * Registry of migratable types. Add one entry per type — the runner needs no changes.
 * Migrate in PLAN.md §9 dependency order: leaves first, then dependents.
 */
export const migrations: Record<string, TypeMigration> = {
  category,
}

export const migrationNames = Object.keys(migrations)
