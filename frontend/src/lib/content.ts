import { portableTextToMarkdown } from "./portable-text";
import { sanityFetch } from "./sanity";
import * as seed from "./content/seed-data";
import type {
  AboutPage,
  Article,
  CareersPage,
  FaqItem,
  GlobalContent,
  Homepage,
  Job,
  LegalPage,
  Project,
  Service,
  Testimonial,
} from "./types";

/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * Content getters. Each queries Sanity (GROQ) and falls back to bundled seed
 * content when the query returns null/empty — so the site renders correctly even
 * with the CMS unreachable (CLAUDE.md). Every getter returns the same shape it
 * always has (see `types.ts`); the Sanity mapping lives entirely in the GROQ
 * projections below, so pages and components did not change.
 *
 * Two Sanity-shape details the projections normalise back to the old contract:
 *   - `slug` is a Sanity slug object → projected as `slug.current` (a plain string).
 *   - `job.type` is stored as `employmentType` in Sanity → projected back to `type`.
 *   - rich `content` is Portable Text → serialised to a Markdown string so the
 *     existing `<Markdown>` renderer and the Markdown seed fallback both work.
 */

const byOrder = <T extends { order: number }>(a: T, b: T) => a.order - b.order;
const byDateDesc = (field: string) => (a: any, b: any) =>
  String(b[field]).localeCompare(String(a[field]));

function seedServiceName(slug: string | null): string | null {
  return seed.services.find((s) => s.slug === slug)?.name ?? null;
}

function seedProjects(): Project[] {
  return seed.projects.map((p) => ({
    ...p,
    serviceName: seedServiceName(p.serviceSlug),
  }));
}

function seedArticles(): Article[] {
  return seed.articles.map((a) => ({
    ...a,
    category: seed.categories.find((c) => c.slug === a.categorySlug) ?? null,
    author: seed.authors.find((au) => au.name === a.authorName) ?? null,
  }));
}

/* -- shared GROQ fragments ------------------------------------------------- */

const FEATURE = `{ title, description, icon }`;
const PROCESS_STEP = `{ title, description }`;
const STAT = `{ value, label }`;
const FAQ = `{ question, answer }`;
const SEO = `seo{ metaTitle, metaDescription }`;

/* -- collection getters ---------------------------------------------------- */

export async function getServices(): Promise<Service[]> {
  const data = await sanityFetch<any[]>(`*[_type == "service"] | order(order asc){
    name, "slug": slug.current, icon, order, tagline, excerpt, overview,
    "offerings": coalesce(offerings, []),
    "benefits": coalesce(benefits[]${FEATURE}, []),
    "processSteps": coalesce(processSteps[]${PROCESS_STEP}, []),
    caseStudyTitle, caseStudySummary,
    "caseStudyResults": coalesce(caseStudyResults[]${STAT}, []),
    "faqs": coalesce(faqs[]${FAQ}, []),
    ${SEO}
  }`);
  const services = data && data.length > 0 ? data : seed.services;
  return [...services].sort(byOrder) as Service[];
}

export async function getProjects(): Promise<Project[]> {
  const data = await sanityFetch<any[]>(`*[_type == "project"] | order(year desc){
    title, "slug": slug.current, client, industry, year, featured,
    summary, challenge, approach, solution,
    "results": coalesce(results[]${STAT}, []),
    "tags": coalesce(tags, []),
    "serviceSlug": service->slug.current,
    "serviceName": service->name,
    testimonialQuote, testimonialAuthor, testimonialRole,
    ${SEO}
  }`);
  if (data && data.length > 0) return data as Project[];
  return seedProjects();
}

export async function getArticles(): Promise<Article[]> {
  const data = await sanityFetch<any[]>(`*[_type == "article"] | order(publishedDate desc){
    title, "slug": slug.current, excerpt, content,
    publishedDate, readingTime, featured,
    "category": category->{ name, "slug": slug.current },
    "author": author->{ name, role, bio },
    ${SEO}
  }`);
  if (data && data.length > 0) {
    return data.map((a) => ({
      ...a,
      content: portableTextToMarkdown(a.content),
    })) as Article[];
  }
  return seedArticles().sort(byDateDesc("publishedDate"));
}

export async function getTestimonials(): Promise<Testimonial[]> {
  const data = await sanityFetch<any[]>(`*[_type == "testimonial"] | order(order asc){
    quote, authorName, authorRole, company, featured, order
  }`);
  const items = data && data.length > 0 ? data : seed.testimonials;
  return [...items].sort(byOrder) as Testimonial[];
}

export async function getFaqItems(): Promise<FaqItem[]> {
  const data = await sanityFetch<any[]>(`*[_type == "faqItem"] | order(order asc){
    question, answer, category, order
  }`);
  const items = data && data.length > 0 ? data : seed.faqItems;
  return [...items].sort(byOrder) as FaqItem[];
}

export async function getJobs(): Promise<Job[]> {
  const data = await sanityFetch<any[]>(`*[_type == "job"] | order(postedDate desc){
    title, "slug": slug.current, department, location,
    "type": employmentType, postedDate, summary, description,
    "responsibilities": coalesce(responsibilities, []),
    "requirements": coalesce(requirements, []),
    "niceToHave": coalesce(niceToHave, [])
  }`);
  const jobs = data && data.length > 0 ? data : seed.jobs;
  return (jobs as any[]).map((j) => ({
    ...j,
    responsibilities: j.responsibilities ?? [],
    requirements: j.requirements ?? [],
    niceToHave: j.niceToHave ?? [],
  })) as Job[];
}

/* -- singleton getters ----------------------------------------------------- */

export async function getGlobal(): Promise<GlobalContent> {
  const data = await sanityFetch<GlobalContent>(`*[_type == "global"][0]{
    siteName, tagline, email, phone, address, mapEmbedUrl,
    linkedinUrl, twitterUrl, githubUrl, footerText
  }`);
  return data ?? seed.global;
}

export async function getHomepage(): Promise<Homepage> {
  const data = await sanityFetch<any>(`*[_type == "homepage"][0]{
    heroEyebrow, heroTitle, heroSubtitle, missionTitle, missionText,
    "stats": coalesce(stats[]${STAT}, []),
    processTitle, "processSteps": coalesce(processSteps[]${PROCESS_STEP}, []),
    industriesTitle, "industries": coalesce(industries[]${FEATURE}, []),
    whyUsTitle, "whyUs": coalesce(whyUs[]${FEATURE}, []),
    ${SEO}
  }`);
  return (data as Homepage) ?? seed.homepage;
}

export async function getAboutPage(): Promise<AboutPage> {
  const data = await sanityFetch<any>(`*[_type == "aboutPage"][0]{
    heroTitle, heroText, storyTitle, storyText, globalTitle, globalText,
    milestonesTitle, "milestones": coalesce(milestones[]{ year, title, description }, []),
    valuesTitle, "values": coalesce(values[]${FEATURE}, []),
    "team": coalesce(team[]{ name, role, bio, funFact }, []),
    "stats": coalesce(stats[]${STAT}, []),
    ${SEO}
  }`);
  return (data as AboutPage) ?? seed.aboutPage;
}

export async function getCareersPage(): Promise<CareersPage> {
  const data = await sanityFetch<any>(`*[_type == "careersPage"][0]{
    heroTitle, heroText,
    cultureTitle, "cultureValues": coalesce(cultureValues[]${FEATURE}, []),
    benefitsTitle, "benefits": coalesce(benefits[]${FEATURE}, []),
    hiringTitle, "hiringSteps": coalesce(hiringSteps[]${PROCESS_STEP}, []),
    ${SEO}
  }`);
  return (data as CareersPage) ?? seed.careersPage;
}

export async function getPrivacyPolicy(): Promise<LegalPage> {
  const data = await sanityFetch<any>(
    `*[_type == "privacyPolicy"][0]{ title, updatedDate, content }`,
  );
  if (!data) return seed.legalPages.privacyPolicy;
  return { ...data, content: portableTextToMarkdown(data.content) } as LegalPage;
}

export async function getTermsOfService(): Promise<LegalPage> {
  const data = await sanityFetch<any>(
    `*[_type == "termsOfService"][0]{ title, updatedDate, content }`,
  );
  if (!data) return seed.legalPages.termsOfService;
  return { ...data, content: portableTextToMarkdown(data.content) } as LegalPage;
}
