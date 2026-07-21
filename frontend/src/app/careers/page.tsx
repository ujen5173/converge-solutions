import type { Metadata } from "next";
import Link from "next/link";

import { Icon } from "@/components/icon";
import { Reveal } from "@/components/motion/reveal";
import { TiltCard } from "@/components/motion/tilt-card";
import { WordRotator } from "@/components/motion/word-rotator";
import { CtaBand } from "@/components/sections/cta-band";
import { InterviewLogistics } from "@/components/sections/interview-logistics";
import { JobsExplorer } from "@/components/sections/jobs-explorer";
import { PageHero } from "@/components/sections/page-hero";
import { ProcessSteps } from "@/components/sections/process-steps";
import { RoleMatcher } from "@/components/sections/role-matcher";
import { SectionHeading } from "@/components/sections/section-heading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getCareersPage, getJobs } from "@/lib/content";
import { TOTAL } from "@/lib/eggs";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const { seo } = await getCareersPage();
  return {
    title: seo?.metaTitle ?? "Careers",
    description:
      seo?.metaDescription ??
      "Join Converge Solutions in Kathmandu — interesting problems, senior colleagues, and room to grow. See our open roles.",
  };
}

const ANCHORS = [
  { id: "culture", label: "Culture" },
  { id: "benefits", label: "Benefits" },
  { id: "hiring", label: "Hiring Process" },
  { id: "open-roles", label: "Open Roles" },
];

const CareersPage = async () => {
  const [careers, jobs] = await Promise.all([getCareersPage(), getJobs()]);
  const departments = [...new Set(jobs.map((j) => j.department))];
  const remoteCount = jobs.filter((j) =>
    j.location.toLowerCase().includes("remote"),
  ).length;

  return (
    <>
      <PageHero
        eyebrow="Careers"
        title={careers.heroTitle}
        text={careers.heroText}
      >
        <Reveal delay={0.15} className="mt-8">
          <p className="mb-6 font-display text-white/80 text-lg">
            Now hiring:{" "}
            <WordRotator
              words={jobs.map((j) => j.title)}
              className="font-semibold text-gradient"
            />
          </p>
          <div className="flex flex-wrap items-center gap-x-8 gap-y-3 text-white/70 text-sm">
            <span>
              <strong className="font-display text-white text-xl">
                {jobs.length}
              </strong>{" "}
              open roles
            </span>
            <span>
              <strong className="font-display text-white text-xl">
                {departments.length}
              </strong>{" "}
              departments
            </span>
            <span>
              <strong className="font-display text-white text-xl">
                {remoteCount}
              </strong>{" "}
              remote-friendly
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-6 mt-7">
            <a
              href="#open-roles"
              className="inline-flex items-center gap-2 bg-primary hover:bg-primary/90 shadow-glow px-6 py-3 rounded-md font-medium text-white text-sm transition-colors"
            >
              Explore Open Roles
              <Badge className="bg-white/20 text-white">{jobs.length}</Badge>
            </a>
            <nav className="flex flex-wrap gap-4" aria-label="Page sections">
              {ANCHORS.map((a, i) => (
                <a
                  key={a.id}
                  href={`#${a.id}`}
                  className="font-display text-white/60 hover:text-white text-sm transition-colors"
                >
                  <span className="mr-1 text-electric/80">
                    {String(i + 1).padStart(2, "0")}/
                  </span>
                  {a.label}
                </a>
              ))}
            </nav>
          </div>
        </Reveal>
      </PageHero>

      <section id="culture" className="py-20 scroll-mt-24">
        <div className="mx-auto px-4 sm:px-6 max-w-6xl">
          <SectionHeading
            index="01"
            eyebrow="Culture"
            title={careers.cultureTitle}
            align="center"
          />
          <div className="gap-6 grid sm:grid-cols-2 lg:grid-cols-3">
            {careers.cultureValues.map((value, i) => (
              <Reveal
                key={value.title}
                delay={i * 0.06}
                variant="scale"
                className="h-full"
              >
                <TiltCard>
                  <div className="bg-card p-6 border hover:border-primary/40 rounded-xl h-full transition-colors duration-300">
                    <span className="inline-flex justify-center items-center bg-primary/10 rounded-lg size-10 text-primary">
                      <Icon name={value.icon} className="size-5" />
                    </span>
                    <h3 className="mt-4 font-display font-semibold">
                      {value.title}
                    </h3>
                    <p className="mt-2 text-muted-foreground text-sm leading-6">
                      {value.description}
                    </p>
                  </div>
                </TiltCard>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section id="benefits" className="bg-muted/50 py-20 scroll-mt-24">
        <div className="mx-auto px-4 sm:px-6 max-w-6xl">
          <SectionHeading
            index="02"
            eyebrow="Benefits"
            title={careers.benefitsTitle}
            align="center"
          />
          <div className="gap-x-10 gap-y-8 grid sm:grid-cols-2 lg:grid-cols-3">
            {careers.benefits.map((benefit, i) => (
              <Reveal
                key={benefit.title}
                delay={i * 0.05}
                variant={i % 2 === 0 ? "left" : "right"}
              >
                <div className="flex items-start gap-4">
                  <span className="inline-flex justify-center items-center bg-primary/10 rounded-lg size-10 text-primary shrink-0">
                    <Icon name={benefit.icon} className="size-5" />
                  </span>
                  <div>
                    <h3 className="font-display font-semibold">
                      {benefit.title}
                    </h3>
                    <p className="mt-1 text-muted-foreground text-sm leading-6">
                      {benefit.description}
                    </p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {careers.hiringSteps?.length > 0 && (
        <section id="hiring" className="py-20 scroll-mt-24">
          <div className="mx-auto px-4 sm:px-6 max-w-6xl">
            <SectionHeading
              index="03"
              eyebrow="Hiring Process"
              title={careers.hiringTitle}
              intro="Four steps, usually two to three weeks end to end. You'll always know where you stand we don't ghost."
              align="center"
            />
            <ProcessSteps steps={careers.hiringSteps} />
          </div>
        </section>
      )}

      {/* Interview logistics — the "how does this actually work" questions the
          process steps above deliberately stay high-level about. */}
      <InterviewLogistics />

      <section id="open-roles" className="bg-muted/50 py-20 scroll-mt-24">
        <div className="mx-auto px-4 sm:px-6 max-w-4xl">
          <SectionHeading
            index="04"
            eyebrow="Open Roles"
            title="Find your team"
            intro={`${jobs.length} open positions across ${departments.length} departments. Not sure where you'd fit? Answer three questions and we'll point you at the right one.`}
          />
          <Reveal variant="scale" className="mb-14">
            <RoleMatcher jobs={jobs} />
          </Reveal>
          <JobsExplorer jobs={jobs} />
        </div>
      </section>

      <section className="py-20">
        <div className="mx-auto px-4 sm:px-6 max-w-4xl">
          <Reveal>
            <div className="p-8 sm:p-10 border border-primary/25 rounded-2xl bg-primary/5 text-center">
              <p className="font-mono text-primary text-xs uppercase tracking-[0.18em]">
                Skip a round
              </p>
              <h2 className="mt-3 font-display font-bold text-2xl sm:text-3xl">
                We hid {TOTAL} things in this website
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-muted-foreground leading-7">
                Some are in the interface. Some are in files no browser renders.
                One is in an HTTP response header. Find all {TOTAL} and you get
                a code that takes your application straight to our engineering
                lead — no first-round screen.
              </p>
              <p className="mx-auto mt-3 max-w-xl text-muted-foreground text-sm">
                We would rather hire the person who went looking.
              </p>
              <Button asChild size="lg" className="mt-7">
                <Link href="/hidden">Start the hunt</Link>
              </Button>
            </div>
          </Reveal>
        </div>
      </section>

      <CtaBand
        title="Don't see your role?"
        text="We're always interested in meeting exceptional people. Send us a note about what you'd bring to Converge."
        buttonLabel="Introduce Yourself"
      />
    </>
  );
};

export default CareersPage;
