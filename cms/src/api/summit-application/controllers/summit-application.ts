import { factories } from '@strapi/strapi';

/** Only these come off the wire. Anything else in `data` is dropped. */
const ALLOWED = ['name', 'email', 'link', 'role', 'hardest', 'wouldHide', 'runSummary'] as const;

const LIMITS: Record<(typeof ALLOWED)[number], number> = {
  name: 100,
  email: 254,
  link: 300,
  role: 120,
  hardest: 120,
  wouldHide: 2000,
  runSummary: 2000,
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default factories.createCoreController(
  'api::summit-application.summit-application',
  ({ strapi }) => ({
    /**
     * Mirrors the contact-submission controller, and for the same reason: the
     * Next server action validates first, but this endpoint authenticates with
     * an API token that could be used from anywhere, so it has to hold the line
     * on its own. Notably `status` is forced to `new` — a caller that could set
     * it to `archived` could file an application straight into the folder
     * nobody opens.
     */
    async create(ctx) {
      const body = (ctx.request.body ?? {}) as { data?: Record<string, unknown> };
      const input = body.data ?? {};

      const fields: Partial<Record<(typeof ALLOWED)[number], string>> = {};
      for (const key of ALLOWED) {
        const value = input[key];
        if (typeof value === 'string') fields[key] = value.trim().slice(0, LIMITS[key]);
      }

      const { name, email, wouldHide } = fields;

      if (!name || !wouldHide) {
        return ctx.badRequest('name and wouldHide are required');
      }
      if (!EMAIL_RE.test(email ?? '')) {
        return ctx.badRequest('A valid email is required');
      }

      await strapi.documents('api::summit-application.summit-application').create({
        data: { ...fields, name, email: email as string, wouldHide, status: 'new' },
      });

      ctx.status = 201;
      return { ok: true };
    },
  }),
);
