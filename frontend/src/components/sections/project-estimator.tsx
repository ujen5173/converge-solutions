"use client";

import {
  ArrowRight,
  Clock,
  Info,
  RotateCcw,
  Users,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import { Reveal } from "@/components/motion/reveal";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Interactive scope-to-budget estimator.
 *
 * "How much will this cost?" is the first question every prospect has and the
 * one every consultancy website refuses to answer. This answers it — as a
 * range, with the assumptions visible — and hands the visitor's own selections
 * to the contact form so the first conversation starts from something concrete.
 *
 * The numbers are indicative bands, not a quote. That is stated on the card
 * rather than buried, because a number a client anchors on and we later walk
 * back is worse than no number at all.
 */

type Option<T extends string> = {
  value: T;
  label: string;
  hint?: string;
};

type Kind = "web" | "mobile" | "cloud" | "integration" | "data";
type Size = "prototype" | "mvp" | "product" | "platform";
type Speed = "flexible" | "planned" | "urgent";
type Extra = "design" | "mobile" | "devops" | "reporting" | "support";

const KINDS: Option<Kind>[] = [
  { value: "web", label: "Web application", hint: "Portals, dashboards, SaaS" },
  { value: "mobile", label: "Mobile app", hint: "iOS, Android, or both" },
  {
    value: "cloud",
    label: "Cloud migration",
    hint: "Lift, re-platform, modernise",
  },
  {
    value: "integration",
    label: "Integration & automation",
    hint: "Systems that don't talk",
  },
  {
    value: "data",
    label: "Data & reporting",
    hint: "Pipelines, warehouses, BI",
  },
];

const SIZES: Option<Size>[] = [
  { value: "prototype", label: "Prototype", hint: "Prove the idea works" },
  { value: "mvp", label: "MVP", hint: "First real users" },
  { value: "product", label: "Full product", hint: "Production, at scale" },
  {
    value: "platform",
    label: "Enterprise platform",
    hint: "Multi-team, multi-year",
  },
];

const SPEEDS: Option<Speed>[] = [
  { value: "flexible", label: "Flexible", hint: "Best value" },
  { value: "planned", label: "Within 3 months", hint: "Typical" },
  {
    value: "urgent",
    label: "As soon as possible",
    hint: "Larger team, higher rate",
  },
];

const EXTRAS: Option<Extra>[] = [
  { value: "design", label: "Product design" },
  { value: "mobile", label: "Companion mobile app" },
  { value: "devops", label: "Cloud & DevOps setup" },
  { value: "reporting", label: "Analytics & reporting" },
  { value: "support", label: "Ongoing support" },
];

/* Base band in USD and base duration in weeks, per project kind. */
const BASE: Record<Kind, { low: number; high: number; weeks: number }> = {
  web: { low: 18000, high: 32000, weeks: 10 },
  mobile: { low: 22000, high: 40000, weeks: 12 },
  cloud: { low: 15000, high: 28000, weeks: 8 },
  integration: { low: 12000, high: 24000, weeks: 7 },
  data: { low: 16000, high: 30000, weeks: 9 },
};

const SIZE_FACTOR: Record<Size, { cost: number; time: number; team: number }> =
  {
    prototype: { cost: 0.35, time: 0.45, team: 2 },
    mvp: { cost: 1, time: 1, team: 4 },
    product: { cost: 2.1, time: 1.8, team: 6 },
    platform: { cost: 4.2, time: 3.1, team: 9 },
  };

const SPEED_FACTOR: Record<Speed, { cost: number; time: number }> = {
  flexible: { cost: 0.92, time: 1.15 },
  planned: { cost: 1, time: 1 },
  urgent: { cost: 1.25, time: 0.78 },
};

const EXTRA_FACTOR: Record<Extra, number> = {
  design: 0.18,
  mobile: 0.35,
  devops: 0.15,
  reporting: 0.16,
  support: 0.12,
};

function money(n: number) {
  // Round to the nearest 1,000 — false precision on an estimate invites the
  // client to treat it as a quote.
  const rounded = Math.round(n / 1000) * 1000;
  return `$${rounded.toLocaleString("en-US")}`;
}

const Choice = <T extends string>({
  legend,
  options,
  value,
  onChange,
  multi,
}: {
  legend: string;
  options: Option<T>[];
  value: T | T[];
  onChange: (v: T) => void;
  multi?: boolean;
}) => {
  const isOn = (v: T) =>
    Array.isArray(value) ? value.includes(v) : value === v;
  return (
    <fieldset>
      <legend className="font-display font-semibold text-sm">{legend}</legend>
      <div className="flex flex-wrap gap-2 mt-3">
        {options.map((opt) => {
          const on = isOn(opt.value);
          return (
            <button
              key={opt.value}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(opt.value)}
              className={cn(
                "px-4 py-2.5 border rounded-xl text-left transition-all duration-300",
                on
                  ? "bg-primary/10 border-primary/50 text-foreground"
                  : "bg-card border-border hover:border-primary/30",
              )}
            >
              <span className="block font-medium text-sm">{opt.label}</span>
              {opt.hint && (
                <span
                  className={cn(
                    "block mt-0.5 text-xs",
                    on ? "text-primary" : "text-muted-foreground",
                  )}
                >
                  {opt.hint}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {multi && (
        <p className="mt-2 text-muted-foreground text-xs">
          Pick as many as apply.
        </p>
      )}
    </fieldset>
  );
};

export const ProjectEstimator = () => {
  const [kind, setKind] = useState<Kind>("web");
  const [size, setSize] = useState<Size>("mvp");
  const [speed, setSpeed] = useState<Speed>("planned");
  const [extras, setExtras] = useState<Extra[]>(["design"]);

  const estimate = useMemo(() => {
    const base = BASE[kind];
    const sf = SIZE_FACTOR[size];
    const pf = SPEED_FACTOR[speed];
    const extraMultiplier =
      1 + extras.reduce((sum, e) => sum + EXTRA_FACTOR[e], 0);

    const low = base.low * sf.cost * pf.cost * extraMultiplier;
    const high = base.high * sf.cost * pf.cost * extraMultiplier;
    const weeks = Math.max(
      3,
      Math.round(base.weeks * sf.time * pf.time * (1 + extras.length * 0.06)),
    );
    const team = sf.team + Math.floor(extras.length / 2);

    return { low, high, weeks, team };
  }, [kind, size, speed, extras]);

  const toggleExtra = (e: Extra) =>
    setExtras((prev) =>
      prev.includes(e) ? prev.filter((x) => x !== e) : [...prev, e],
    );

  const reset = () => {
    setKind("web");
    setSize("mvp");
    setSpeed("planned");
    setExtras(["design"]);
  };

  /* Hand the selections to the contact form. They land in the message body, so
     the first email we get already says what the visitor is trying to build. */
  const summary = [
    `Project type: ${KINDS.find((k) => k.value === kind)?.label}`,
    `Scope: ${SIZES.find((s) => s.value === size)?.label}`,
    `Timeline: ${SPEEDS.find((s) => s.value === speed)?.label}`,
    extras.length
      ? `Also needs: ${extras
          .map((e) => EXTRAS.find((x) => x.value === e)?.label)
          .join(", ")}`
      : "No add-ons selected",
    `Indicative range from your estimator: ${money(estimate.low)}–${money(
      estimate.high,
    )} over roughly ${estimate.weeks} weeks.`,
    "",
    "A little about the project:",
  ].join("\n");

  return (
    <section id="estimator" className="bg-muted/50 py-20 scroll-mt-24">
      <div className="mx-auto px-4 sm:px-6 max-w-6xl">
        <Reveal className="max-w-2xl">
          <p className="font-mono font-medium text-primary text-xs uppercase tracking-[0.18em]">
            Budget estimator
          </p>
          <h2 className="mt-3 font-display font-bold text-3xl text-balance tracking-tight">
            What does something like this cost?
          </h2>
          <p className="mt-4 text-muted-foreground leading-8">
            Most agencies make you book a call to find out. Answer four
            questions and see the range we&apos;d actually quote in — then bring
            it to a conversation.
          </p>
        </Reveal>

        <div className="items-start gap-8 grid lg:grid-cols-[1.3fr_1fr] mt-12">
          <Reveal className="space-y-8">
            <Choice
              legend="What are you building?"
              options={KINDS}
              value={kind}
              onChange={setKind}
            />
            <Choice
              legend="How far do you need to go?"
              options={SIZES}
              value={size}
              onChange={setSize}
            />
            <Choice
              legend="When do you need it?"
              options={SPEEDS}
              value={speed}
              onChange={setSpeed}
            />
            <Choice
              legend="Anything else you'd want from us?"
              options={EXTRAS}
              value={extras}
              onChange={toggleExtra}
              multi
            />
          </Reveal>

          {/* Sticky result card so the number stays visible while choosing */}
          <Reveal variant="right" className="lg:top-28 lg:sticky">
            <div className="relative p-6 sm:p-8 border border-white/10 rounded-2xl overflow-hidden text-white dark band-dark">
              <div
                className="absolute inset-0 grid-overlay"
                aria-hidden="true"
              />
              <div className="relative">
                <p className="font-mono font-medium text-white/50 text-[11px] uppercase tracking-[0.18em]">
                  Indicative range
                </p>
                <p
                  className="mt-2 font-display font-bold text-3xl sm:text-4xl tabular-nums tracking-tight"
                  aria-live="polite"
                >
                  <span className="text-gradient">{money(estimate.low)}</span>
                  <span className="mx-1.5 text-white/40">–</span>
                  <span className="text-gradient">{money(estimate.high)}</span>
                </p>

                <dl className="gap-4 grid grid-cols-2 mt-6 pt-6 border-white/10 border-t">
                  <div>
                    <dt className="flex items-center gap-1.5 text-[11px] text-white/50 uppercase tracking-wider">
                      <Clock className="size-3" />
                      Timeline
                    </dt>
                    <dd className="mt-1 font-display font-semibold text-lg tabular-nums">
                      ~{estimate.weeks} weeks
                    </dd>
                  </div>
                  <div>
                    <dt className="flex items-center gap-1.5 text-[11px] text-white/50 uppercase tracking-wider">
                      <Users className="size-3" />
                      Team
                    </dt>
                    <dd className="mt-1 font-display font-semibold text-lg tabular-nums">
                      {estimate.team} people
                    </dd>
                  </div>
                </dl>

                <p className="flex gap-2 mt-6 pt-5 border-white/10 border-t text-white/55 text-xs leading-5">
                  <Info className="mt-0.5 size-3.5 shrink-0" />
                  <span>
                    A planning range, not a quote. Real numbers come after we
                    understand your constraints — and we&apos;ll tell you if
                    your budget doesn&apos;t fit the scope.
                  </span>
                </p>

                <Button asChild size="lg" className="shadow-glow mt-6 w-full">
                  <Link
                    href={`/contact?message=${encodeURIComponent(summary)}`}
                  >
                    <Wallet className="size-4" />
                    Discuss this estimate
                    <ArrowRight className="size-4" />
                  </Link>
                </Button>

                <button
                  type="button"
                  onClick={reset}
                  className="flex items-center gap-1.5 mx-auto mt-4 text-white/45 hover:text-white/80 text-xs transition-colors"
                >
                  <RotateCcw className="size-3" />
                  Start over
                </button>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
};
