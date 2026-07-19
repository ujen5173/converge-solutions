import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  CalendarDays,
  Check,
  MapPin,
  Plus,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Reveal } from "@/components/motion/reveal";
import { PageHero } from "@/components/sections/page-hero";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getGlobal, getJobs } from "@/lib/content";

export const revalidate = 60;

type Params = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const jobs = await getJobs();
  return jobs.map((j) => ({ slug: j.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const job = (await getJobs()).find((j) => j.slug === slug);
  if (!job) return {};
  return { title: `${job.title} Careers`, description: job.summary };
}

function ListSection({
  title,
  items,
  icon: ItemIcon,
}: {
  title: string;
  items: string[];
  icon: typeof Check;
}) {
  if (items.length === 0) return null;
  return (
    <Reveal className="mt-10">
      <h2 className="font-display font-semibold text-xl tracking-tight">
        {title}
      </h2>
      <ul className="space-y-3 mt-4">
        {items.map((item) => (
          <li key={item} className="flex items-start gap-3">
            <ItemIcon className="mt-1 size-4 text-primary shrink-0" />
            <span className="text-muted-foreground leading-7">{item}</span>
          </li>
        ))}
      </ul>
    </Reveal>
  );
}

export default async function JobDetailPage({ params }: Params) {
  const { slug } = await params;
  const [jobs, global] = await Promise.all([getJobs(), getGlobal()]);
  const job = jobs.find((j) => j.slug === slug);
  if (!job) notFound();

  const applyHref = `mailto:careers@convergesolutions.com?subject=${encodeURIComponent(
    `Application: ${job.title}`,
  )}`;

  return (
    <>
      <PageHero eyebrow={job.department} title={job.title} text={job.summary}>
        <Reveal delay={0.15} className="flex flex-wrap items-center gap-3 mt-6">
          <Badge className="bg-white/10 text-white">
            <Briefcase className="size-3" /> {job.type}
          </Badge>
          <Badge className="bg-white/10 text-white">
            <MapPin className="size-3" /> {job.location}
          </Badge>
          <Badge className="bg-white/10 text-white">
            <CalendarDays className="size-3" /> Posted{" "}
            {new Date(job.postedDate).toLocaleDateString("en-US", {
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
          </Badge>
        </Reveal>
      </PageHero>

      <section className="py-16">
        <div className="mx-auto px-4 sm:px-6 max-w-3xl">
          <Reveal>
            <Link
              href="/careers#open-roles"
              className="inline-flex items-center gap-1.5 font-medium text-primary text-sm"
            >
              <ArrowLeft className="size-4" /> All open roles
            </Link>
            <p className="mt-8 text-muted-foreground text-lg leading-8">
              {job.description}
            </p>
          </Reveal>

          <ListSection
            title="What you'll do"
            items={job.responsibilities}
            icon={ArrowRight}
          />
          <ListSection
            title="What we're looking for"
            items={job.requirements}
            icon={Check}
          />
          <ListSection
            title="Nice to have"
            items={job.niceToHave}
            icon={Plus}
          />

          <Reveal className="mt-12">
            <div className="relative p-8 rounded-2xl overflow-hidden text-white text-center dark band-dark">
              <div
                className="absolute inset-0 grid-overlay"
                aria-hidden="true"
              />
              <div className="relative">
                <h2 className="font-display font-bold text-2xl">
                  Sound like you?
                </h2>
                <p className="mx-auto mt-2 max-w-md text-white/70 text-sm leading-6">
                  Send your résumé and a few lines about why this role fits. We
                  reply to every application.
                </p>
                <Button asChild size="lg" className="shadow-glow mt-6">
                  <a href={applyHref}>
                    Apply for this Role
                    <ArrowRight className="size-4" />
                  </a>
                </Button>
                <p className="mt-4 text-white/50 text-xs">
                  Or email careers@convergesolutions.com · {global.phone}
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
