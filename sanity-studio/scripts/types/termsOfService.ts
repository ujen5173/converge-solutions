import { makeLegalDocMigration } from './legalDocument'

/**
 * termsOfService — Strapi SINGLE type `terms-of-service`. See `legalDocument.ts` for the shared shape
 * (title + updatedDate + Markdown→Portable Text content). `_id` is the bare fixed `"termsOfService"`.
 *
 * This is the LAST type migrated, so its `verify` expects every other type — including the
 * `privacyPolicy` singleton migrated just before it — to be present and unchanged.
 */
const termsOfService = makeLegalDocMigration({
  type: 'termsOfService',
  source: 'terms-of-service',
  fixedId: 'termsOfService',
  previousCounts: {
    category: 4,
    author: 4,
    article: 7,
    service: 4,
    project: 8,
    job: 8,
    testimonial: 8,
    faqItem: 12,
    global: 1,
    homepage: 1,
    aboutPage: 1,
    careersPage: 1,
    privacyPolicy: 1,
  },
})

export default termsOfService
