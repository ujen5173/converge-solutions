import { factories } from '@strapi/strapi';
import type { Core } from '@strapi/strapi';

const ALLOWED_TEXT = ['fullName', 'email', 'jobTitle', 'jobSlug', 'notes'] as const;

type TextField = (typeof ALLOWED_TEXT)[number];

const LIMITS: Record<TextField, number> = {
  fullName: 100,
  email: 254,
  jobTitle: 200,
  jobSlug: 200,
  notes: 5000,
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Documents only. Matches the accept list in the careers modal. */
const ACCEPTED_MIME = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

const toMediaId = (value: unknown): number | null => {
  const id = typeof value === 'string' ? Number(value) : value;
  return typeof id === 'number' && Number.isInteger(id) && id > 0 ? id : null;
};

/**
 * Delete files this request uploaded but that no entry ended up referencing.
 *
 * The frontend uploads the CV before creating the application, so a rejected
 * create leaves the file on disk — a candidate's document at a live public URL
 * that nothing in the admin panel accounts for. Cleaning up here rather than
 * from the frontend keeps `upload.destroy` off the API token.
 *
 * Only unattached files are touched: a caller could name a media ID that
 * belongs to an existing application, and a failed create must not take
 * someone else's CV down with it.
 *
 * A module-level function rather than a controller method — every property of
 * a controller object is typed as a Koa handler, so a helper hung off `this`
 * doesn't typecheck and is reachable as a route handler if one is ever pointed
 * at it by name.
 */
async function discardOrphans(strapi: Core.Strapi, ids: number[]) {
  for (const id of ids) {
    try {
      const file = await strapi.db
        .query('plugin::upload.file')
        .findOne({ where: { id }, populate: ['related'] });

      if (!file || (file.related?.length ?? 0) > 0) continue;

      await strapi.plugin('upload').service('upload').remove(file);
    } catch (error) {
      strapi.log.error(`[job-application] Could not discard file ${id}: ${error}`);
    }
  }
}

export default factories.createCoreController(
  'api::job-application.job-application',
  ({ strapi }) => ({
    /**
     * Whitelisted create — see contact-submission for the reasoning on why the
     * default core create isn't used. Extra wrinkle here: `cv` and
     * `coverLetter` are media IDs, so the caller is naming a row in the upload
     * table rather than sending content. Those IDs are checked to be real files
     * of an accepted document type before they're attached, otherwise a
     * malformed ID silently produces an application with no readable CV.
     */
    async create(ctx) {
      const body = (ctx.request.body ?? {}) as { data?: Record<string, unknown> };
      const input = body.data ?? {};

      const cvId = toMediaId(input.cv);
      const coverLetterId = toMediaId(input.coverLetter);

      // Every early return past this point runs through `reject`, so a request
      // that uploaded files and then failed validation doesn't strand them.
      const uploaded = [cvId, coverLetterId].filter((id): id is number => id !== null);
      const reject = async (message: string) => {
        await discardOrphans(strapi, uploaded);
        return ctx.badRequest(message);
      };

      const fields: Partial<Record<TextField, string>> = {};
      for (const key of ALLOWED_TEXT) {
        const value = input[key];
        if (typeof value === 'string') fields[key] = value.trim().slice(0, LIMITS[key]);
      }

      const { fullName, email, jobSlug, jobTitle, notes } = fields;

      if (!fullName) return reject('fullName is required');
      if (!EMAIL_RE.test(email ?? '')) return reject('A valid email is required');
      if (cvId === null) return reject('A CV attachment is required');

      /**
       * The slug arrives in a hidden form field, so it is caller-controlled.
       * Storing it unchecked means applications can land against roles that
       * were never posted — indistinguishable in the admin panel from a real
       * one, and impossible to route to the right hiring manager.
       */
      if (!jobSlug) return reject('jobSlug is required');
      const job = await strapi.db
        .query('api::job.job')
        .findOne({ where: { slug: jobSlug }, select: ['id', 'title'] });
      if (!job) return reject('That role is no longer open');

      const fileIds = coverLetterId === null ? [cvId] : [cvId, coverLetterId];
      const files = await strapi.db
        .query('plugin::upload.file')
        .findMany({ where: { id: { $in: fileIds } }, select: ['id', 'mime'] });

      if (files.length !== fileIds.length) return reject('Attachment not found');
      if (files.some((file: { mime: string }) => !ACCEPTED_MIME.includes(file.mime))) {
        return reject('Attachments must be a PDF or Word document');
      }

      try {
        await strapi.documents('api::job-application.job-application').create({
          data: {
            fullName,
            email: email as string,
            // Trust the CMS's own title over the one the form sent, so a
            // renamed role doesn't leave stale titles in the inbox.
            jobTitle: job.title ?? jobTitle,
            jobSlug,
            notes,
            cv: cvId,
            coverLetter: coverLetterId,
            status: 'new',
          },
        });
      } catch (error) {
        await discardOrphans(strapi, uploaded);
        throw error;
      }

      ctx.status = 201;
      return { ok: true };
    },
  }),
);
