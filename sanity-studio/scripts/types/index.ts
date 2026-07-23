import type { TypeMigration } from '../lib/migration'
import aboutPage from './aboutPage'
import article from './article'
import careersPage from './careersPage'
import author from './author'
import category from './category'
import faqItem from './faqItem'
import global from './global'
import homepage from './homepage'
import job from './job'
import privacyPolicy from './privacyPolicy'
import project from './project'
import service from './service'
import termsOfService from './termsOfService'
import testimonial from './testimonial'

/**
 * Registry of migratable types. Add one entry per type — the runner needs no changes.
 * Migrate in PLAN.md §9 dependency order: leaves first, then dependents.
 */
export const migrations: Record<string, TypeMigration> = {
  category,
  author,
  article,
  service,
  project,
  job,
  testimonial,
  faqItem,
  global,
  homepage,
  aboutPage,
  careersPage,
  privacyPolicy,
  termsOfService,
}

export const migrationNames = Object.keys(migrations)
