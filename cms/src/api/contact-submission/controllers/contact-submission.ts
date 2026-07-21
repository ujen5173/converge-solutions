import { factories } from '@strapi/strapi';

/** Only these come off the wire. Anything else in `data` is dropped. */
const ALLOWED = [
  'firstName',
  'lastName',
  'email',
  'phone',
  'company',
  'message',
  'source',
] as const;

const LIMITS: Record<(typeof ALLOWED)[number], number> = {
  firstName: 100,
  lastName: 100,
  email: 254,
  phone: 40,
  company: 200,
  message: 5000,
  source: 100,
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default factories.createCoreController(
  'api::contact-submission.contact-submission',
  ({ strapi }) => ({
    /**
     * The Next server action validates too, but this endpoint has to hold the
     * line on its own — the API token it authenticates with could be used from
     * anywhere, and the default core `create` would happily accept whatever
     * fields the caller sent, including `status`. Pre-setting `status:
     * "archived"` would let a submission land already filed away where nobody
     * looks at it.
     */
    async create(ctx) {
      const body = (ctx.request.body ?? {}) as { data?: Record<string, unknown> };
      const input = body.data ?? {};

      const fields: Partial<Record<(typeof ALLOWED)[number], string>> = {};
      for (const key of ALLOWED) {
        const value = input[key];
        if (typeof value === 'string') fields[key] = value.trim().slice(0, LIMITS[key]);
      }

      const { firstName, email, message } = fields;

      if (!firstName || !message) {
        return ctx.badRequest('firstName and message are required');
      }
      if (!EMAIL_RE.test(email ?? '')) {
        return ctx.badRequest('A valid email is required');
      }

      await strapi.documents('api::contact-submission.contact-submission').create({
        data: { ...fields, firstName, email: email as string, message, status: 'new' },
      });

      // Deliberately not echoing the entry back. The caller already has every
      // value it sent, and a 201 with a body invites clients to start depending
      // on reading submissions through this endpoint.
      ctx.status = 201;
      return { ok: true };
    },
  }),
);
