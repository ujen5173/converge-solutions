"use client";

import { ArrowLeft, ArrowRight, RotateCcw, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";

import { JobCard } from "@/components/sections/cards";
import { Button } from "@/components/ui/button";
import type { Job } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * The 3-question fit finder: answer what you love, where you work best, and
 * what sounds like you it scores the live openings and recommends a team.
 * Traits are inferred from job data, so it keeps working as roles change in
 * the CMS.
 */

type Answers = { focus?: string; place?: string; flavor?: string };

const QUESTIONS: {
  key: keyof Answers;
  question: string;
  options: { label: string; value: string; hint: string }[];
}[] = [
  {
    key: "focus",
    question: "What kind of work makes you lose track of time?",
    options: [
      {
        label: "Building products hands-on",
        value: "engineering",
        hint: "Code, systems, shipping",
      },
      {
        label: "Designing how things look & work",
        value: "design",
        hint: "Research, flows, pixels",
      },
      {
        label: "Advising, planning, leading",
        value: "consulting",
        hint: "Strategy, clients, roadmaps",
      },
    ],
  },
  {
    key: "place",
    question: "Where do you do your best work?",
    options: [
      {
        label: "My own space, fully remote",
        value: "remote",
        hint: "Deep focus, async-first",
      },
      {
        label: "Around a whiteboard with people",
        value: "hybrid",
        hint: "Naikap office energy",
      },
      {
        label: "Honestly, a mix of both",
        value: "any",
        hint: "Flexibility wins",
      },
    ],
  },
  {
    key: "flavor",
    question: "Pick the sentence that sounds most like you",
    options: [
      {
        label: "I make systems scale and never fall over",
        value: "infra",
        hint: "Cloud, pipelines, uptime",
      },
      {
        label: "I ship features people actually touch",
        value: "product",
        hint: "Apps, interfaces, delivery",
      },
      {
        label: "Quality is my love language",
        value: "quality",
        hint: "Testing, rigor, safety nets",
      },
      {
        label: "I turn business problems into plans",
        value: "people",
        hint: "Clients, strategy, alignment",
      },
    ],
  },
];

function jobTraits(job: Job) {
  const title = job.title.toLowerCase();
  const flavor = /cloud|devops|platform|sre/.test(title)
    ? "infra"
    : /qa|test|quality/.test(title)
      ? "quality"
      : /consultant|manager|advis/.test(title)
        ? "people"
        : "product";
  return {
    focus: job.department.toLowerCase().includes("design")
      ? "design"
      : job.department.toLowerCase().includes("consult")
        ? "consulting"
        : "engineering",
    remote: job.location.toLowerCase().includes("remote"),
    hybrid: /hybrid|kathmandu/.test(job.location.toLowerCase()),
    flavor,
  };
}

export function RoleMatcher({ jobs }: { jobs: Job[] }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const done = step >= QUESTIONS.length;

  const matches = useMemo(() => {
    if (!done) return [];
    return jobs
      .map((job) => {
        const t = jobTraits(job);
        let score = 0;
        if (answers.focus && t.focus === answers.focus) score += 3;
        if (answers.place === "remote" && t.remote) score += 1;
        if (answers.place === "hybrid" && t.hybrid) score += 1;
        if (answers.place === "any") score += 1;
        if (answers.flavor && t.flavor === answers.flavor) score += 2;
        return { job, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);
  }, [jobs, answers, done]);

  const pick = (key: keyof Answers, value: string) => {
    setAnswers((a) => ({ ...a, [key]: value }));
    setStep((s) => s + 1);
  };
  const reset = () => {
    setAnswers({});
    setStep(0);
  };

  const strongMatch = matches[0] && matches[0].score >= 4;

  return (
    <div className="relative p-8 sm:p-10 rounded-3xl overflow-hidden text-white dark band-dark">
      <div className="absolute inset-0 grid-overlay" aria-hidden="true" />
      <div className="relative">
        <div className="flex flex-wrap justify-between items-center gap-3">
          <p className="inline-flex items-center gap-2 font-display font-medium text-electric text-sm uppercase tracking-widest">
            <Sparkles className="size-4" />
            Find your fit 3 questions
          </p>
          {/* Progress */}
          <div className="flex items-center gap-1.5">
            {QUESTIONS.map((q, i) => (
              <span
                key={q.key}
                className={cn(
                  "rounded-full h-1.5 transition-all duration-300",
                  i < step
                    ? "w-6 bg-electric"
                    : i === step && !done
                      ? "w-6 bg-white/60"
                      : "w-1.5 bg-white/20",
                )}
              />
            ))}
          </div>
        </div>

        {!done ? (
          <div
            key={step}
            className="slide-in-from-right-4 mt-6 animate-in duration-300 fade-in"
          >
            <h3 className="font-display font-bold text-2xl text-balance tracking-tight">
              {QUESTIONS[step].question}
            </h3>
            <div className="gap-3 grid sm:grid-cols-2 mt-6">
              {QUESTIONS[step].options.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => pick(QUESTIONS[step].key, opt.value)}
                  className="group bg-white/5 hover:bg-electric/10 p-4 border border-white/15 hover:border-electric rounded-xl text-left transition-all duration-200"
                >
                  <span className="flex justify-between items-center font-display font-semibold">
                    {opt.label}
                    <ArrowRight className="opacity-0 group-hover:opacity-100 size-4 text-electric transition-all group-hover:translate-x-0.5" />
                  </span>
                  <span className="block mt-1 text-white/55 text-sm">
                    {opt.hint}
                  </span>
                </button>
              ))}
            </div>
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                className="inline-flex items-center gap-1.5 mt-5 text-white/60 hover:text-white text-sm transition-colors"
              >
                <ArrowLeft className="size-4" /> Back
              </button>
            )}
          </div>
        ) : (
          <div className="slide-in-from-bottom-4 mt-6 animate-in duration-400 fade-in">
            <h3 className="font-display font-bold text-2xl text-balance tracking-tight">
              {strongMatch
                ? `You sound like our next ${matches[0].job.title}`
                : "A few teams would fight over you"}
            </h3>
            <p className="mt-2 text-white/65 text-sm leading-6">
              {strongMatch
                ? "Here's where your answers point and two more worth a look:"
                : "No single bullseye, but these openings overlap most with your answers:"}
            </p>
            <div className="space-y-3 mt-6">
              {matches.map(({ job }) => (
                <JobCard key={job.slug} job={job} />
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-4 mt-6">
              <Button
                variant="outline"
                onClick={reset}
                className="bg-transparent hover:bg-white/10 border-white/20 text-white hover:text-white"
              >
                <RotateCcw className="size-4" />
                Try different answers
              </Button>
              <a
                href="#open-roles"
                className="font-medium text-electric text-sm hover:underline"
              >
                Or browse all roles below
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
