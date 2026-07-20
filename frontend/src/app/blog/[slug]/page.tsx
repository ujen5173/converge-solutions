import { ArrowLeft, CalendarDays, Clock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Markdown } from "@/components/markdown";
import { Reveal } from "@/components/motion/reveal";
import { ArticleCard } from "@/components/sections/cards";
import { CtaBand } from "@/components/sections/cta-band";
import { Badge } from "@/components/ui/badge";
import { getArticles } from "@/lib/content";
import { jsonLdScript } from "@/lib/utils";

export const revalidate = 60;

type Params = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const articles = await getArticles();
  return articles.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const article = (await getArticles()).find((a) => a.slug === slug);
  if (!article) return {};
  const title = article.seo?.metaTitle ?? article.title;
  const description = article.seo?.metaDescription ?? article.excerpt;
  return {
    title,
    description,
    openGraph: { type: "article", title, description },
  };
}

const ArticlePage = async ({ params }: Params) => {
  const { slug } = await params;
  const articles = await getArticles();
  const article = articles.find((a) => a.slug === slug);
  if (!article) notFound();

  const related = articles
    .filter(
      (a) =>
        a.slug !== slug &&
        (!article.category || a.category?.slug === article.category.slug),
    )
    .slice(0, 3);
  const fill = articles
    .filter((a) => a.slug !== slug && !related.includes(a))
    .slice(0, 3 - related.length);
  const more = [...related, ...fill];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: article.title,
    description: article.excerpt,
    datePublished: article.publishedDate,
    author: article.author
      ? { "@type": "Person", name: article.author.name }
      : undefined,
    publisher: { "@type": "Organization", name: "Converge Solutions" },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(jsonLd) }}
      />

      <section className="relative pt-36 pb-16 overflow-hidden text-white dark band-dark">
        <div className="absolute inset-0 grid-overlay" aria-hidden="true" />
        <div className="relative mx-auto px-4 sm:px-6 max-w-3xl">
          <Reveal>
            <Link
              href="/blog"
              className="inline-flex items-center gap-1.5 font-medium text-electric text-sm"
            >
              <ArrowLeft className="size-4" /> All articles
            </Link>
            <div className="flex flex-wrap items-center gap-3 mt-6 text-white/60 text-xs">
              {article.category && (
                <Badge className="bg-white/10 text-white">
                  {article.category.name}
                </Badge>
              )}
              <span className="inline-flex items-center gap-1">
                <CalendarDays className="size-3" />
                {new Date(article.publishedDate).toLocaleDateString("en-US", {
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="size-3" />
                {article.readingTime} min read
              </span>
            </div>
            <h1 className="mt-4 font-display font-bold text-3xl sm:text-4xl text-balance tracking-tight">
              {article.title}
            </h1>
            <p className="mt-4 text-white/70 text-lg leading-8">
              {article.excerpt}
            </p>
          </Reveal>
        </div>
      </section>

      <article className="py-16">
        <div className="mx-auto px-4 sm:px-6 max-w-3xl">
          <Markdown content={article.content} />

          {article.author && (
            <Reveal className="mt-14">
              <div className="flex items-start gap-4 bg-muted/40 p-6 border rounded-xl">
                <span className="flex justify-center items-center rounded-full size-14 font-display font-bold text-white text-lg dark band-dark shrink-0">
                  {article.author.name
                    .split(" ")
                    .map((w) => w[0])
                    .slice(0, 2)
                    .join("")}
                </span>
                <div>
                  <p className="font-display font-semibold">
                    {article.author.name}
                  </p>
                  <p className="text-primary text-sm">{article.author.role}</p>
                  <p className="mt-2 text-muted-foreground text-sm leading-6">
                    Part of the Converge Solutions team writing about what we
                    learn building technology for ambitious organizations.
                  </p>
                </div>
              </div>
            </Reveal>
          )}
        </div>
      </article>

      {more.length > 0 && (
        <section className="bg-muted/50 py-20">
          <div className="mx-auto px-4 sm:px-6 max-w-6xl">
            <h2 className="mb-8 font-display font-bold text-2xl tracking-tight">
              Keep reading
            </h2>
            <div className="gap-6 grid md:grid-cols-3">
              {more.map((a) => (
                <Reveal key={a.slug} className="h-full">
                  <ArticleCard article={a} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      <CtaBand />
    </>
  );
};

export default ArticlePage;
