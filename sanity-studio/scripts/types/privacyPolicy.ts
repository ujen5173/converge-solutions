import { makeLegalDocMigration } from './legalDocument'

/**
 * privacyPolicy — Strapi SINGLE type `privacy-policy`. See `legalDocument.ts` for the shared shape
 * (title + updatedDate + Markdown→Portable Text content). `_id` is the bare fixed `"privacyPolicy"`.
 *
 * This is the first of the two legal singletons, so its `verify` expects every collection type plus
 * the four earlier singletons (global/homepage/aboutPage/careersPage) to be present and unchanged.
 */
const privacyPolicy = makeLegalDocMigration({
  type: 'privacyPolicy',
  source: 'privacy-policy',
  fixedId: 'privacyPolicy',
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
  },
})

export default privacyPolicy
