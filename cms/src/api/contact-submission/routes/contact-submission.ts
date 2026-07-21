/**
 * Contact submissions are write-only over REST.
 *
 * `createCoreRouter` would generate find / findOne / update / delete alongside
 * create. Those routes held every message the public has ever sent us — names,
 * emails, phone numbers — behind nothing but a permission checkbox. One
 * mis-tick in Settings → Roles → Public, or one API token created as "Full
 * access" instead of custom, and the whole table is a single GET away.
 *
 * Not generating them removes the possibility rather than guarding it. The team
 * reads submissions in the admin panel (Content Manager → Contact Submission),
 * which goes through the admin API and its own authentication.
 */
export default {
  routes: [
    {
      method: 'POST',
      path: '/contact-submissions',
      handler: 'contact-submission.create',
      config: {
        // Still permission-gated: the public role is never granted
        // `contact-submission.create`, so this requires the frontend's token.
        policies: [],
        middlewares: [],
      },
    },
  ],
};
