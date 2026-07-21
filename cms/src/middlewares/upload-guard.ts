import type { Core } from '@strapi/strapi';

/**
 * MIME allow-list for `POST /api/upload`.
 *
 * The upload plugin has no config option for this — the `security.allowedTypes`
 * block that used to sit in `config/plugins.ts` was silently ignored, so the
 * only thing standing between the internet and an arbitrary file on disk was
 * the check in the Next server action. That check never runs when something
 * posts to the content API directly with the frontend's token.
 *
 * The site only ever uploads CVs and cover letters through the content API
 * (images and other media go in via the admin panel, which doesn't pass through
 * this route), so the list is deliberately narrow.
 */
const ALLOWED_MIME = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

/**
 * Extensions are checked as well as MIME. `ctx.request.files` reports the
 * browser-supplied content type, which is trivially spoofed — matching the
 * extension too means a `.exe` renamed nowhere still has to claim a document
 * MIME *and* carry a document extension to get through.
 */
const ALLOWED_EXT = new Set(['.pdf', '.doc', '.docx']);

interface IncomingFile {
  originalFilename?: string | null;
  mimetype?: string | null;
  size?: number;
}

const extensionOf = (name: string) => {
  const dot = name.lastIndexOf('.');
  return dot === -1 ? '' : name.slice(dot).toLowerCase();
};

const middleware: Core.MiddlewareFactory = (_config, { strapi }) => {
  const maxBytes = strapi.config.get<number>('plugin::upload.sizeLimit', 10 * 1024 * 1024);

  return async (ctx, next) => {
    const isContentApiUpload = ctx.method === 'POST' && ctx.path === '/api/upload';

    if (!isContentApiUpload) {
      return next();
    }

    const raw = (ctx.request as { files?: Record<string, unknown> }).files ?? {};
    const files = Object.values(raw).flat() as IncomingFile[];

    if (files.length === 0) {
      return ctx.badRequest('No file provided');
    }

    for (const file of files) {
      const name = file.originalFilename ?? '';
      const mime = file.mimetype ?? '';

      if (!ALLOWED_MIME.has(mime) || !ALLOWED_EXT.has(extensionOf(name))) {
        strapi.log.warn(`[upload-guard] Rejected "${name}" (${mime || 'no mime'}) from ${ctx.ip}`);
        return ctx.badRequest('Only PDF and Word documents can be uploaded');
      }

      if (typeof file.size === 'number' && file.size > maxBytes) {
        return ctx.badRequest(
          `File is larger than the ${Math.round(maxBytes / 1024 / 1024)}MB limit`,
        );
      }
    }

    return next();
  };
};

export default middleware;
