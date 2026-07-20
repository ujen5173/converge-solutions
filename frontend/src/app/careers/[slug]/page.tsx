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
import { ApplyModal } from "@/components/sections/apply-modal";
import { InterviewLogistics } from "@/components/sections/interview-logistics";
import { PageHero } from "@/components/sections/page-hero";
import { ProcessSteps } from "@/components/sections/process-steps";
import { SectionHeading } from "@/components/sections/section-heading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getCareersPage, getGlobal, getJobs } from "@/lib/content";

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

const ListSection = ({
  title,
  items,
  icon: ItemIcon,
}: {
  title: string;
  items: string[];
  icon: typeof Check;
}) => {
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
};

const JobDetailPage = async ({ params }: Params) => {
  const { slug } = await params;
  const [jobs, global, careers] = await Promise.all([
    getJobs(),
    getGlobal(),
    getCareersPage(),
  ]);
  const job = jobs.find((j) => j.slug === slug);
  if (!job) notFound();

  // Prefer roles in the same department, then backfill with any other opening
  const others = jobs.filter((j) => j.slug !== job.slug);
  const related = [
    ...others.filter((j) => j.department === job.department),
    ...others.filter((j) => j.department !== job.department),
  ].slice(0, 2);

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
        <div className="items-start gap-12 grid lg:grid-cols-[minmax(0,1fr)_18rem] mx-auto px-4 sm:px-6 max-w-5xl">
          <div className="min-w-0">
            <Reveal>
              <Link
                href="/careers#open-roles"
                className="inline-flex items-center gap-1.5 font-medium text-primary text-sm hover:gap-2.5 transition-all duration-300"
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

            {/* Plain list, not the old tick-box "fit" widget — candidates were
                being asked to fill in a form that went nowhere. */}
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
          </div>

          {/* Sticky apply rail keeps the CTA and role facts in reach */}
          <Reveal
            variant="right"
            className="lg:top-28 lg:sticky lg:block hidden"
          >
            <div className="bg-card p-6 border rounded-xl">
              <p className="font-display font-semibold">Interested?</p>
              <p className="mt-2 text-muted-foreground text-sm leading-6">
                We read every application and reply either way.
              </p>
              <ApplyModal jobTitle={job.title} jobSlug={job.slug}>
                <Button className="shadow-glow mt-5 w-full">
                  Apply now
                  <ArrowRight className="size-4" />
                </Button>
              </ApplyModal>
              <dl className="space-y-3 mt-6 pt-5 border-t text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Department</dt>
                  <dd className="font-medium text-right">{job.department}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Type</dt>
                  <dd className="font-medium text-right">{job.type}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Location</dt>
                  <dd className="font-medium text-right">{job.location}</dd>
                </div>
              </dl>
            </div>
          </Reveal>
        </div>
      </section>

      {/* What happens after you apply */}
      {careers.hiringSteps?.length > 0 && (
        <section className="bg-muted/50 py-20">
          <div className="mx-auto px-4 sm:px-6 max-w-6xl">
            <SectionHeading
              eyebrow="What happens next"
              title={careers.hiringTitle}
              intro="No black box. Here's exactly what follows once you hit apply."
              align="center"
            />
            <ProcessSteps steps={careers.hiringSteps} />
          </div>
        </section>
      )}

      <InterviewLogistics />

      <section className="py-16">
        <div className="mx-auto px-4 sm:px-6 max-w-3xl">
          <Reveal className="mt-0">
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
                <ApplyModal jobTitle={job.title} jobSlug={job.slug}>
                  <Button size="lg" className="shadow-glow mt-6">
                    Apply for this Role
                    <ArrowRight className="size-4" />
                  </Button>
                </ApplyModal>
                <p className="mt-4 text-white/50 text-xs">
                  Or email{" "}
                  <a
                    href={applyHref}
                    className="hover:text-white/80 underline underline-offset-2"
                  >
                    careers@convergesolutions.com
                  </a>{" "}
                  · {global.phone}
                </p>
              </div>
            </div>
          </Reveal>

          {related.length > 0 && (
            <div className="mt-16">
              <Reveal>
                <h2 className="font-display font-semibold text-xl tracking-tight">
                  Other roles you might like
                </h2>
              </Reveal>
              <div className="gap-4 grid sm:grid-cols-2 mt-6">
                {related.map((r, i) => (
                  <Reveal key={r.slug} delay={i * 0.08} className="h-full">
                    <Link
                      href={`/careers/${r.slug}`}
                      className="group block bg-card hover:shadow-lg p-5 border hover:border-primary/40 rounded-xl h-full transition-all duration-300"
                    >
                      <p className="font-mono font-medium text-primary text-xs uppercase tracking-[0.18em]">
                        {r.department}
                      </p>
                      <h3 className="mt-2 font-display font-semibold group-hover:text-primary transition-colors duration-300">
                        {r.title}
                      </h3>
                      <p className="mt-2 text-muted-foreground text-sm leading-6 line-clamp-2">
                        {r.summary}
                      </p>
                      <span className="inline-flex items-center gap-1.5 mt-4 font-medium text-primary text-sm group-hover:gap-3 transition-all duration-300">
                        View role
                        <ArrowRight className="size-3.5" />
                      </span>
                    </Link>
                  </Reveal>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
};

export default JobDetailPage;
