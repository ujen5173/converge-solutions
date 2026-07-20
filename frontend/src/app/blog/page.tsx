import { ArrowRight, Clock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Reveal } from "@/components/motion/reveal";
import { ArticleCard } from "@/components/sections/cards";
import { CtaBand } from "@/components/sections/cta-band";
import { PageHero } from "@/components/sections/page-hero";
import { Badge } from "@/components/ui/badge";
import { getArticles } from "@/lib/content";
import { cn } from "@/lib/utils";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Blog",
  description:
    "Industry insights, engineering practice, and company news from the Converge Solutions team.",
};

type SearchParams = { searchParams: Promise<{ category?: string }> };

const BlogPage = async ({ searchParams }: SearchParams) => {
  const [{ category }, articles] = await Promise.all([
    searchParams,
    getArticles(),
  ]);

  const categories = [
    ...new Map(
      articles
        .filter((a) => a.category)
        .map((a) => [a.category!.slug, a.category!]),
    ).values(),
  ];
  const active = categories.find((c) => c.slug === category)?.slug;
  const visible = active
    ? articles.filter((a) => a.category?.slug === active)
    : articles;

  const [featured, ...rest] = visible;

  return (
    <>
      <PageHero
        eyebrow="Insights"
        title="Ideas worth building on"
        text="Practical writing on engineering, cloud economics, and technology strategy from the people doing the work."
      />

      <section className="py-20">
        <div className="mx-auto px-4 sm:px-6 max-w-6xl">
          <Reveal className="flex flex-wrap gap-2 mb-10">
            <Link
              href="/blog"
              className={cn(
                "px-4 py-1.5 border rounded-full font-medium text-sm transition-colors",
                !active
                  ? "border-primary bg-primary text-white"
                  : "hover:border-primary/50",
              )}
            >
              All posts
            </Link>
            {categories.map((c) => (
              <Link
                key={c.slug}
                href={`/blog?category=${c.slug}`}
                className={cn(
                  "px-4 py-1.5 border rounded-full font-medium text-sm transition-colors",
                  active === c.slug
                    ? "border-primary bg-primary text-white"
                    : "hover:border-primary/50",
                )}
              >
                {c.name}
              </Link>
            ))}
          </Reveal>

          {featured && (
            <Reveal className="mb-12">
              <Link href={`/blog/${featured.slug}`} className="group block">
                <article className="relative p-8 sm:p-12 rounded-2xl overflow-hidden text-white dark band-dark">
                  <div
                    className="absolute inset-0 grid-overlay"
                    aria-hidden="true"
                  />
                  <div className="relative max-w-2xl">
                    <div className="flex items-center gap-3 text-white/60 text-xs">
                      {featured.category && (
                        <Badge className="bg-white/10 text-white">
                          {featured.category.name}
                        </Badge>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <Clock className="size-3" />
                        {featured.readingTime} min read
                      </span>
                    </div>
                    <h2 className="mt-4 font-display font-bold text-2xl sm:text-3xl text-balance tracking-tight">
                      {featured.title}
                    </h2>
                    <p className="mt-3 text-white/70 leading-7">
                      {featured.excerpt}
                    </p>
                    <span className="inline-flex items-center gap-1.5 mt-5 font-medium text-electric text-sm">
                      Read article
                      <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </article>
              </Link>
            </Reveal>
          )}

          <div className="gap-6 grid md:grid-cols-2 lg:grid-cols-3">
            {rest.map((article, i) => (
              <Reveal key={article.slug} delay={i * 0.05} className="h-full">
                <ArticleCard article={article} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <CtaBand
        title="Prefer answers to articles?"
        text="If any of these topics touch a live problem in your business, skip the reading list and talk to us directly."
      />
    </>
  );
};

export default BlogPage;
