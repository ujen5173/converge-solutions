/**
 * Job applications are write-only over REST — same reasoning as
 * contact-submission, with more at stake: these entries carry a candidate's
 * name, email and a link to their CV. No find / findOne / update / delete route
 * is generated, so there is no REST path that returns an application.
 *
 * Applications are read in the admin panel (Content Manager → Job Application).
 */
export default {
  routes: [
    {
      method: 'POST',
      path: '/job-applications',
      handler: 'job-application.create',
      config: {
        policies: [],
        middlewares: [],
      },
    },
  ],
};
