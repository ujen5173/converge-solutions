import { fetchApi } from "./strapi";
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

const byOrder = <T extends { order: number }>(a: T, b: T) => a.order - b.order;
const byDateDesc = (field: string) => (a: any, b: any) =>
  String(b[field]).localeCompare(String(a[field]));

function seedServiceName(slug: string | null): string | null {
  return seed.services.find((s) => s.slug === slug)?.name ?? null;
}

function mapApiProject(p: any): Project {
  return {
    ...p,
    tags: p.tags ?? [],
    results: p.results ?? [],
    serviceSlug: p.service?.slug ?? null,
    serviceName: p.service?.name ?? null,
  };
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

export async function getServices(): Promise<Service[]> {
  const data = await fetchApi<any[]>("services", {
    "populate[benefits]": "true",
    "populate[processSteps]": "true",
    "populate[caseStudyResults]": "true",
    "populate[faqs]": "true",
    "pagination[pageSize]": "100",
  });
  const services = data && data.length > 0 ? data : seed.services;
  return [...services].sort(byOrder) as Service[];
}

export async function getService(slug: string): Promise<Service | null> {
  const services = await getServices();
  return services.find((s) => s.slug === slug) ?? null;
}

export async function getProjects(): Promise<Project[]> {
  const data = await fetchApi<any[]>("projects", {
    "populate[results]": "true",
    "populate[service]": "true",
    "pagination[pageSize]": "100",
    sort: "year:desc",
  });
  if (data && data.length > 0) return data.map(mapApiProject);
  return seedProjects();
}

export async function getProject(slug: string): Promise<Project | null> {
  const projects = await getProjects();
  return projects.find((p) => p.slug === slug) ?? null;
}

export async function getArticles(): Promise<Article[]> {
  const data = await fetchApi<any[]>("articles", {
    "populate[category]": "true",
    "populate[author]": "true",
    "pagination[pageSize]": "100",
    sort: "publishedDate:desc",
  });
  if (data && data.length > 0) return data as Article[];
  return seedArticles().sort(byDateDesc("publishedDate"));
}

export async function getArticle(slug: string): Promise<Article | null> {
  const articles = await getArticles();
  return articles.find((a) => a.slug === slug) ?? null;
}

export async function getTestimonials(): Promise<Testimonial[]> {
  const data = await fetchApi<any[]>("testimonials", {
    "pagination[pageSize]": "100",
    sort: "order:asc",
  });
  const items = data && data.length > 0 ? data : seed.testimonials;
  return [...items].sort(byOrder) as Testimonial[];
}

export async function getFaqItems(): Promise<FaqItem[]> {
  const data = await fetchApi<any[]>("faq-items", {
    "pagination[pageSize]": "100",
    sort: "order:asc",
  });
  const items = data && data.length > 0 ? data : seed.faqItems;
  return [...items].sort(byOrder) as FaqItem[];
}

export async function getJobs(): Promise<Job[]> {
  const data = await fetchApi<any[]>("jobs", {
    "pagination[pageSize]": "100",
    sort: "postedDate:desc",
  });
  const jobs = data && data.length > 0 ? data : seed.jobs;
  return (jobs as any[]).map((j) => ({
    ...j,
    responsibilities: j.responsibilities ?? [],
    requirements: j.requirements ?? [],
    niceToHave: j.niceToHave ?? [],
  })) as Job[];
}

export async function getJob(slug: string): Promise<Job | null> {
  const jobs = await getJobs();
  return jobs.find((j) => j.slug === slug) ?? null;
}

export async function getGlobal(): Promise<GlobalContent> {
  const data = await fetchApi<GlobalContent>("global");
  return data ?? seed.global;
}

export async function getHomepage(): Promise<Homepage> {
  const data = await fetchApi<any>("homepage", {
    "populate[stats]": "true",
    "populate[processSteps]": "true",
    "populate[industries]": "true",
    "populate[whyUs]": "true",
  });
  return (data as Homepage) ?? seed.homepage;
}

export async function getAboutPage(): Promise<AboutPage> {
  const data = await fetchApi<any>("about-page", {
    "populate[values]": "true",
    "populate[team]": "true",
    "populate[stats]": "true",
    "populate[milestones]": "true",
  });
  return (data as AboutPage) ?? seed.aboutPage;
}

export async function getCareersPage(): Promise<CareersPage> {
  const data = await fetchApi<any>("careers-page", {
    "populate[cultureValues]": "true",
    "populate[benefits]": "true",
    "populate[hiringSteps]": "true",
  });
  return (data as CareersPage) ?? seed.careersPage;
}

export async function getPrivacyPolicy(): Promise<LegalPage> {
  const data = await fetchApi<LegalPage>("privacy-policy");
  return data ?? seed.legalPages.privacyPolicy;
}

export async function getTermsOfService(): Promise<LegalPage> {
  const data = await fetchApi<LegalPage>("terms-of-service");
  return data ?? seed.legalPages.termsOfService;
}
