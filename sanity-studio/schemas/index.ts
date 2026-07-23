import type { SchemaTypeDefinition } from 'sanity'

// Objects (from Strapi shared components) — registered before documents that use them.
import blockContent from './objects/blockContent'
import seo from './objects/seo'
import stat from './objects/stat'
import feature from './objects/feature'
import processStep from './objects/processStep'
import milestone from './objects/milestone'
import faq from './objects/faq'
import teamMember from './objects/teamMember'

// Documents — singletons
import global from './documents/global'
import homepage from './documents/homepage'
import aboutPage from './documents/aboutPage'
import careersPage from './documents/careersPage'
import privacyPolicy from './documents/privacyPolicy'
import termsOfService from './documents/termsOfService'

// Documents — collections
import author from './documents/author'
import category from './documents/category'
import article from './documents/article'
import service from './documents/service'
import project from './documents/project'
import job from './documents/job'
import testimonial from './documents/testimonial'
import faqItem from './documents/faqItem'

export const objectTypes: SchemaTypeDefinition[] = [
  blockContent,
  seo,
  stat,
  feature,
  processStep,
  milestone,
  faq,
  teamMember,
]

export const singletonTypes: SchemaTypeDefinition[] = [
  global,
  homepage,
  aboutPage,
  careersPage,
  privacyPolicy,
  termsOfService,
]

export const collectionTypes: SchemaTypeDefinition[] = [
  author,
  category,
  article,
  service,
  project,
  job,
  testimonial,
  faqItem,
]

export const schemaTypes: SchemaTypeDefinition[] = [
  ...objectTypes,
  ...singletonTypes,
  ...collectionTypes,
]

export default schemaTypes
