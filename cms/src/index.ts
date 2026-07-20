import type { Core } from '@strapi/strapi';
import * as seed from './seed-data';

/**
 * Content types the public role can read. Reads only — the form intake types
 * (contact-submission, job-application) and the upload plugin are deliberately
 * absent, so the frontend must authenticate its writes with STRAPI_API_TOKEN.
 * Leaving them public would let anyone POST entries or files straight at
 * Strapi, bypassing the validation in the Next server actions.
 */
const PUBLIC_READ_UIDS = [
  'api::service.service',
  'api::project.project',
  'api::article.article',
  'api::category.category',
  'api::author.author',
  'api::testimonial.testimonial',
  'api::faq-item.faq-item',
  'api::job.job',
  'api::global.global',
  'api::homepage.homepage',
  'api::about-page.about-page',
  'api::careers-page.careers-page',
  'api::privacy-policy.privacy-policy',
  'api::terms-of-service.terms-of-service',
];

async function setPublicPermissions(strapi: Core.Strapi) {
  const publicRole = await strapi.db
    .query('plugin::users-permissions.role')
    .findOne({ where: { type: 'public' } });
  if (!publicRole) return;

  const actions: string[] = [];
  for (const uid of PUBLIC_READ_UIDS) {
    actions.push(`${uid}.find`, `${uid}.findOne`);
  }

  for (const action of actions) {
    const existing = await strapi.db
      .query('plugin::users-permissions.permission')
      .findOne({ where: { action, role: publicRole.id } });
    if (!existing) {
      await strapi.db
        .query('plugin::users-permissions.permission')
        .create({ data: { action, role: publicRole.id } });
    }
  }

  await revokePublicWrites(strapi, publicRole.id);
}

/**
 * Earlier builds granted the public role create access on contact-submission.
 * Databases seeded back then keep that permission row, so drop it explicitly
 * rather than only omitting it from the grant list above.
 */
const REVOKED_PUBLIC_ACTIONS = [
  'api::contact-submission.contact-submission.create',
  'api::job-application.job-application.create',
  'plugin::upload.content-api.upload',
];

async function revokePublicWrites(strapi: Core.Strapi, roleId: number) {
  for (const action of REVOKED_PUBLIC_ACTIONS) {
    const existing = await strapi.db
      .query('plugin::users-permissions.permission')
      .findOne({ where: { action, role: roleId } });
    if (existing) {
      await strapi.db
        .query('plugin::users-permissions.permission')
        .delete({ where: { id: existing.id } });
      strapi.log.info(`[permissions] Revoked public access: ${action}`);
    }
  }
}

async function seedContent(strapi: Core.Strapi) {
  const doc = (uid: string) => strapi.documents(uid as any) as any;

  const existing = await doc('api::service.service').count();
  if (existing > 0) {
    strapi.log.info('[seed] Content already present, skipping seed.');
    return;
  }
  strapi.log.info('[seed] Seeding Converge Solutions demo content…');

  // Services (keep a slug → documentId map for relations)
  const serviceIds: Record<string, string> = {};
  for (const s of seed.services) {
    const created = await doc('api::service.service').create({ data: s });
    serviceIds[s.slug] = created.documentId;
  }

  // Projects (linked to services)
  for (const p of seed.projects) {
    const { serviceSlug, ...data } = p;
    await doc('api::project.project').create({
      data: { ...data, service: serviceIds[serviceSlug] ?? null },
    });
  }

  // Categories and authors, then articles
  const categoryIds: Record<string, string> = {};
  for (const c of seed.categories) {
    const created = await doc('api::category.category').create({ data: c });
    categoryIds[c.slug] = created.documentId;
  }
  const authorIds: Record<string, string> = {};
  for (const a of seed.authors) {
    const created = await doc('api::author.author').create({ data: a });
    authorIds[a.name] = created.documentId;
  }
  for (const a of seed.articles) {
    const { categorySlug, authorName, ...data } = a;
    await doc('api::article.article').create({
      data: {
        ...data,
        category: categoryIds[categorySlug] ?? null,
        author: authorIds[authorName] ?? null,
      },
    });
  }

  for (const t of seed.testimonials) {
    await doc('api::testimonial.testimonial').create({ data: t });
  }
  for (const f of seed.faqItems) {
    await doc('api::faq-item.faq-item').create({ data: f });
  }
  for (const j of seed.jobs) {
    await doc('api::job.job').create({ data: j });
  }

  // Single types
  await doc('api::global.global').create({ data: seed.global });
  await doc('api::homepage.homepage').create({ data: seed.homepage });
  await doc('api::about-page.about-page').create({ data: seed.aboutPage });
  await doc('api::careers-page.careers-page').create({ data: seed.careersPage });
  await doc('api::privacy-policy.privacy-policy').create({ data: seed.legalPages.privacyPolicy });
  await doc('api::terms-of-service.terms-of-service').create({ data: seed.legalPages.termsOfService });

  strapi.log.info('[seed] Done.');
}

export default {
  register() {},

  async bootstrap({ strapi }: { strapi: Core.Strapi }) {
    await seedContent(strapi);
    await setPublicPermissions(strapi);
  },
};
