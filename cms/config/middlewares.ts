import type { Core } from '@strapi/strapi';

const config = ({ env }: Core.Config.Shared.ConfigParams): Core.Config.Middlewares => [
  'strapi::logger',
  'strapi::errors',
  'strapi::security',
  {
    name: 'strapi::cors',
    config: {
      /**
       * Strapi's default is `origin: '*'`, which lets any page on the internet
       * read this API from a visitor's browser. Nothing behind the public role
       * is secret, but there's no reason to hand out the surface either — and
       * a wildcard here is the kind of thing that stops being harmless the
       * moment someone opens up one more permission.
       *
       * Server-to-server calls (the Next server components and server actions)
       * are unaffected: CORS is a browser rule, not a server one.
       */
      origin: env.array('FRONTEND_URLS', ['http://localhost:3000']),
      methods: ['GET', 'POST', 'HEAD', 'OPTIONS'],
    },
  },
  'strapi::poweredBy',
  'strapi::query',
  'strapi::body',
  'strapi::session',
  'strapi::favicon',
  'strapi::public',
  // After `strapi::body`, which is what parses the multipart request into
  // `ctx.request.files` for the guard to inspect.
  'global::upload-guard',
];

export default config;
