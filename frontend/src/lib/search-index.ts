import {
  getArticles,
  getFaqItems,
  getJobs,
  getProjects,
  getServices,
} from "@/lib/content";

/**
 * Flattened, link-per-row view of everything on the site, built for the command
 * palette.
 *
 * It is assembled on the server and serialised into the layout once. The site
 * has on the order of fifty linkable things, so shipping the whole index costs
 * a few KB and buys instant, offline, zero-round-trip search — a search API
 * would be slower and more machinery for a corpus this size.
 */

export type SearchGroup =
  | "Pages"
  | "Services"
  | "Work"
  | "Articles"
  | "Careers"
  | "Answers";

export interface SearchEntry {
  id: string;
  title: string;
  subtitle: string;
  group: SearchGroup;
  href: string;
  /** Extra terms folded into matching but never displayed. */
  keywords: string;
}

const PAGES: SearchEntry[] = [
  {
    id: "page-home",
    title: "Home",
    subtitle: "Technology that moves business forward",
    group: "Pages",
    href: "/",
    keywords: "start index landing",
  },
  {
    id: "page-about",
    title: "About Us",
    subtitle: "Our story, team, and global reach",
    group: "Pages",
    href: "/about",
    keywords: "company history leadership values milestones kathmandu",
  },
  {
    id: "page-services",
    title: "Services",
    subtitle: "What we do and how we engage",
    group: "Pages",
    href: "/services",
    keywords: "offerings capabilities",
  },
  {
    id: "page-portfolio",
    title: "Portfolio",
    subtitle: "Case studies and delivered work",
    group: "Pages",
    href: "/portfolio",
    keywords: "projects case studies clients work",
  },
  {
    id: "page-blog",
    title: "Blog",
    subtitle: "Writing from the team",
    group: "Pages",
    href: "/blog",
    keywords: "articles insights writing news",
  },
  {
    id: "page-careers",
    title: "Careers",
    subtitle: "Open roles and how we hire",
    group: "Pages",
    href: "/careers",
    keywords: "jobs hiring vacancies work with us apply interview",
  },
  {
    id: "page-faq",
    title: "FAQ",
    subtitle: "Common questions, answered",
    group: "Pages",
    href: "/faq",
    keywords: "questions help support",
  },
  {
    id: "page-testimonials",
    title: "Testimonials",
    subtitle: "What clients say about working with us",
    group: "Pages",
    href: "/testimonials",
    keywords: "reviews references quotes clients",
  },
  {
    id: "page-contact",
    title: "Contact",
    subtitle: "Start a conversation",
    group: "Pages",
    href: "/contact",
    keywords: "email phone address get in touch enquiry quote",
  },
];

export async function getSearchIndex(): Promise<SearchEntry[]> {
  const [services, projects, articles, jobs, faqs] = await Promise.all([
    getServices(),
    getProjects(),
    getArticles(),
    getJobs(),
    getFaqItems(),
  ]);

  return [
    ...PAGES,
    ...services.map((s) => ({
      id: `service-${s.slug}`,
      title: s.name,
      subtitle: s.excerpt,
      group: "Services" as const,
      href: `/services/${s.slug}`,
      keywords: "",
    })),
    ...projects.map((p) => ({
      id: `project-${p.slug}`,
      title: p.title,
      subtitle: p.summary,
      group: "Work" as const,
      href: `/portfolio/${p.slug}`,
      keywords: "case study project client",
    })),
    ...articles.map((a) => ({
      id: `article-${a.slug}`,
      title: a.title,
      subtitle: a.excerpt,
      group: "Articles" as const,
      href: `/blog/${a.slug}`,
      keywords: "blog post article",
    })),
    ...jobs.map((j) => ({
      id: `job-${j.slug}`,
      title: j.title,
      subtitle: `${j.department} · ${j.location}`,
      group: "Careers" as const,
      href: `/careers/${j.slug}`,
      keywords: `job role vacancy apply ${j.type}`,
    })),
    ...faqs.map((f, i) => ({
      id: `faq-${i}`,
      title: f.question,
      subtitle: f.answer,
      group: "Answers" as const,
      href: "/faq",
      keywords: "question answer help",
    })),
  ];
}
