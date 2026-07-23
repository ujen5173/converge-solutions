import { defineCliConfig } from 'sanity/cli'

export default defineCliConfig({
  api: {
    projectId: process.env.SANITY_STUDIO_PROJECT_ID || 'v0etj5lk',
    dataset: process.env.SANITY_STUDIO_DATASET || 'production',
  },
  // Hosted Studio URL: https://converge-solutions.sanity.studio
  // `sanity deploy` uses this instead of prompting; change it and redeploy to rename.
  studioHost: 'converge-solutions',
})
