export interface Stat {
  value: string;
  label: string;
}

/**
 * Optional per-entry metadata overrides. Absent on bundled seed content, so
 * every consumer falls back to values derived from the entry itself.
 */
export interface Seo {
  metaTitle?: string;
  metaDescription?: string;
}

export interface Feature {
  title: string;
  description: string;
  icon: string;
}

export interface ProcessStep {
  title: string;
  description: string;
}

export interface Faq {
  question: string;
  answer: string;
}

export interface TeamMember {
  name: string;
  role: string;
  bio: string;
  funFact?: string;
}

export interface Milestone {
  year: string;
  title: string;
  description: string;
}

export interface Service {
  name: string;
  slug: string;
  icon: string;
  order: number;
  tagline: string;
  excerpt: string;
  overview: string;
  offerings: string[];
  benefits: Feature[];
  processSteps: ProcessStep[];
  caseStudyTitle: string;
  caseStudySummary: string;
  caseStudyResults: Stat[];
  faqs: Faq[];
  seo?: Seo;
}

export interface Project {
  title: string;
  slug: string;
  client: string;
  industry: string;
  year: string;
  featured: boolean;
  summary: string;
  challenge: string;
  approach: string;
  solution: string;
  results: Stat[];
  tags: string[];
  serviceSlug: string | null;
  serviceName: string | null;
  testimonialQuote: string;
  testimonialAuthor: string;
  testimonialRole: string;
  seo?: Seo;
}

export interface Author {
  name: string;
  role: string;
  bio: string;
}

export interface Category {
  name: string;
  slug: string;
}

export interface Article {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  publishedDate: string;
  readingTime: number;
  featured: boolean;
  category: Category | null;
  author: Author | null;
  seo?: Seo;
}

export interface Testimonial {
  quote: string;
  authorName: string;
  authorRole: string;
  company: string;
  featured: boolean;
  order: number;
}

export interface FaqItem extends Faq {
  category: string;
  order: number;
}

export interface Job {
  title: string;
  slug: string;
  department: string;
  location: string;
  type: string;
  postedDate: string;
  summary: string;
  description: string;
  responsibilities: string[];
  requirements: string[];
  niceToHave: string[];
}

export interface GlobalContent {
  siteName: string;
  tagline: string;
  email: string;
  phone: string;
  address: string;
  mapEmbedUrl: string;
  linkedinUrl: string;
  twitterUrl: string;
  githubUrl: string;
  footerText: string;
}

export interface Homepage {
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  missionTitle: string;
  missionText: string;
  stats: Stat[];
  processTitle: string;
  processSteps: ProcessStep[];
  industriesTitle: string;
  industries: Feature[];
  whyUsTitle: string;
  whyUs: Feature[];
  seo?: Seo;
}

export interface AboutPage {
  heroTitle: string;
  heroText: string;
  storyTitle: string;
  storyText: string;
  globalTitle: string;
  globalText: string;
  milestonesTitle: string;
  milestones: Milestone[];
  valuesTitle: string;
  values: Feature[];
  team: TeamMember[];
  stats: Stat[];
  seo?: Seo;
}

export interface CareersPage {
  heroTitle: string;
  heroText: string;
  cultureTitle: string;
  cultureValues: Feature[];
  benefitsTitle: string;
  benefits: Feature[];
  hiringTitle: string;
  hiringSteps: ProcessStep[];
  seo?: Seo;
}

export interface LegalPage {
  title: string;
  updatedDate: string;
  content: string;
}
