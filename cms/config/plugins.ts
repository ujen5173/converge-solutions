import type { Core } from '@strapi/strapi';

const config = ({ env }: Core.Config.Shared.ConfigParams): Core.Config.Plugin => ({
  'users-permissions': {
    config: {
      jwtManagement: 'refresh',
      sessions: {
        httpOnly: true,
      },
    },
  },
  upload: {
    config: {
      /**
       * Strapi's upload plugin defaults to a 1GB `sizeLimit`. The careers modal
       * and the Next server action both cap at 10MB, but neither is in the path
       * when something posts to /api/upload with the API token directly.
       *
       * Note this is the only file constraint the plugin itself understands —
       * it has no allowed/denied MIME options, despite what an earlier version
       * of this file implied. Type filtering lives in
       * `src/middlewares/upload-guard.ts`.
       */
      sizeLimit: env.int('UPLOAD_MAX_BYTES', 10 * 1024 * 1024),
    },
  },
});

export default config;
