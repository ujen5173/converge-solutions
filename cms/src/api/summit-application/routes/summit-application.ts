/**
 * Summit applications are write-only over REST, exactly as contact submissions
 * are — see that file for the full reasoning. In short: `createCoreRouter`
 * would also generate find / findOne / update / delete, and those routes would
 * expose every applicant's name, email, and portfolio link behind a single
 * permission checkbox. Not generating them removes the possibility instead of
 * guarding it.
 *
 * The team reads these in the admin panel (Content Manager → Summit
 * Application), which uses the admin API and its own authentication.
 */
export default {
  routes: [
    {
      method: 'POST',
      path: '/summit-applications',
      handler: 'summit-application.create',
      config: {
        // Still permission-gated: the public role is never granted
        // `summit-application.create`, so this requires the frontend's token.
        policies: [],
        middlewares: [],
      },
    },
  ],
};
