"use client";

import { useActionState } from "react";
import { Check, Copy, Mountain } from "lucide-react";
import { useState } from "react";

import { submitSummit, type SummitFormState } from "@/app/hidden/actions";
import { BotFields } from "@/components/sections/bot-fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { COMPLETION_CODE, getRun, TOTAL, type Run } from "@/lib/eggs";

const INITIAL: SummitFormState = { status: "idle", message: "" };

/** "3 days, 4 hours" / "51 minutes" — long runs are the interesting ones. */
const humanize = (ms: number): string => {
  const min = Math.round(ms / 60000);
  if (min < 60) return `${min} minute${min === 1 ? "" : "s"}`;
  const hours = Math.round(min / 60);
  if (hours < 48) return `${hours} hour${hours === 1 ? "" : "s"}`;
  const days = Math.floor(hours / 24);
  const rem = hours % 24;
  return `${days} day${days === 1 ? "" : "s"}${rem ? `, ${rem} hour${rem === 1 ? "" : "s"}` : ""}`;
};

/** Plain-text digest of the run, attached to the submission. */
const describeRun = (run: Run): string => {
  const lines = run.order.map(
    (e, i) =>
      `${String(i + 1).padStart(2, "0")}. ${e.name}${
        e.at
          ? ` — ${new Date(e.at).toISOString()}`
          : " — (before timings were recorded)"
      }`,
  );
  const total =
    run.durationMs === null
      ? "Total: unknown (run began before timings were recorded)"
      : `Total: ${humanize(run.durationMs)} from first egg to last`;
  return [...lines, "", total].join("\n");
};

/**
 * The summit: what a visitor sees after finding all ten.
 *
 * Two jobs. It has to feel like a reward — hence the run report, which is the
 * one thing here nobody else can see and which costs us nothing to show. And it
 * has to actually reach us, which means the same bot fields, rate limit, and
 * server-side validation as every other public form on the site; finishing the
 * hunt is a client-side fact and can't be trusted as authorisation.
 *
 * The questions are deliberately not a job application. Name and email are the
 * only conventional fields; the one that matters is the last one, which asks
 * them to design an egg we didn't think of. That answer is worth more than a CV
 * for the kind of person this whole thing is built to find.
 */
export const SummitForm = () => {
  const [state, formAction, pending] = useActionState(submitSummit, INITIAL);
  const [copied, setCopied] = useState(false);
  // Read once on mount: the run is finished, so it will not change under us,
  // and re-reading per render would rebuild the digest on every keystroke.
  const [run] = useState<Run>(() => getRun());

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(COMPLETION_CODE);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked — the code is on screen and selectable anyway.
    }
  };

  if (state.status === "success") {
    return (
      <div className="p-8 sm:p-12 border border-primary/30 rounded-2xl bg-primary/5 text-center">
        <Mountain className="mx-auto size-10 text-primary" aria-hidden="true" />
        <h2 className="mt-4 font-display font-bold text-2xl">Summit reached</h2>
        <p className="mx-auto mt-3 max-w-md text-muted-foreground leading-7">
          {state.message}
        </p>
        <p className="mt-6 font-mono text-muted-foreground text-xs">
          {COMPLETION_CODE}
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="p-8 sm:p-10 border border-primary/30 rounded-2xl bg-primary/5 text-center">
        <Mountain className="mx-auto size-10 text-primary" aria-hidden="true" />
        <p className="mt-4 font-mono text-primary text-xs uppercase tracking-[0.18em]">
          {TOTAL} of {TOTAL}
        </p>
        <h2 className="mt-3 font-display font-bold text-3xl">
          You found every one.
        </h2>
        <p className="mx-auto mt-3 max-w-lg text-muted-foreground leading-7">
          That was not meant to be easy. Most people who open the console never
          type a command, and almost nobody reads a response header for fun.
        </p>

        <button
          type="button"
          onClick={copyCode}
          className="inline-flex items-center gap-2 bg-card mt-6 px-4 py-2.5 border border-border rounded-lg font-mono text-sm hover:bg-muted transition-colors"
        >
          {copied ? (
            <Check className="size-4 text-primary" />
          ) : (
            <Copy className="size-4 text-muted-foreground" />
          )}
          {COMPLETION_CODE}
        </button>
      </div>

      <div className="mt-8 p-6 border border-border rounded-xl bg-card">
        <h3 className="font-display font-semibold">Your run</h3>
        <ol className="mt-4 space-y-1.5 font-mono text-sm">
          {run.order.map((egg, i) => (
            <li key={egg.id} className="flex gap-3">
              <span className="text-muted-foreground tabular-nums">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="flex-1 min-w-0 truncate">{egg.name}</span>
            </li>
          ))}
        </ol>
        {run.durationMs !== null && (
          <p className="mt-4 pt-4 border-border border-t text-muted-foreground text-sm">
            First egg to last: {humanize(run.durationMs)}.
          </p>
        )}
      </div>

      <form action={formAction} className="space-y-5 mt-8">
        <BotFields />
        <input
          type="hidden"
          name="runSummary"
          value={describeRun(run)}
          readOnly
        />

        <div className="gap-5 grid sm:grid-cols-2">
          <div>
            <label
              htmlFor="summit-name"
              className="block mb-2 font-medium text-sm"
            >
              Your name
            </label>
            <Input id="summit-name" name="name" required maxLength={100} />
          </div>
          <div>
            <label
              htmlFor="summit-email"
              className="block mb-2 font-medium text-sm"
            >
              Email
            </label>
            <Input
              id="summit-email"
              name="email"
              type="email"
              required
              maxLength={254}
            />
          </div>
        </div>

        <div className="gap-5 grid sm:grid-cols-2">
          <div>
            <label
              htmlFor="summit-link"
              className="block mb-2 font-medium text-sm"
            >
              Where can we see your work?{" "}
              <span className="text-muted-foreground">(optional)</span>
            </label>
            <Input
              id="summit-link"
              name="link"
              maxLength={300}
              placeholder="github.com/..."
            />
          </div>
          <div>
            <label
              htmlFor="summit-role"
              className="block mb-2 font-medium text-sm"
            >
              What do you want to build?{" "}
              <span className="text-muted-foreground">(optional)</span>
            </label>
            <Input
              id="summit-role"
              name="role"
              maxLength={120}
              placeholder="Frontend, infra, mobile, something else"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="summit-hardest"
            className="block mb-2 font-medium text-sm"
          >
            Which one nearly beat you?
          </label>
          <select
            id="summit-hardest"
            name="hardest"
            defaultValue=""
            className="bg-transparent px-3 py-2 border border-input rounded-md w-full h-10 text-sm"
          >
            <option value="">Pick one</option>
            {run.order.map((egg) => (
              <option key={egg.id} value={egg.name}>
                {egg.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="summit-would-hide"
            className="block mb-2 font-medium text-sm"
          >
            You&apos;ve seen ours. What would you have hidden that we
            didn&apos;t?
          </label>
          <p className="mb-2 text-muted-foreground text-sm leading-6">
            This is the actual question. Everything above it is paperwork — the
            answer here is what we&apos;ll talk about when we call you.
          </p>
          <Textarea
            id="summit-would-hide"
            name="wouldHide"
            required
            rows={5}
            maxLength={2000}
            placeholder="Be specific. Where would it live, what would trigger it, and why would that be the one worth finding?"
          />
        </div>

        {state.status === "error" && (
          <p role="alert" className="text-destructive text-sm">
            {state.message}
          </p>
        )}

        <Button type="submit" size="lg" disabled={pending} className="w-full">
          {pending ? "Sending..." : "Claim your place"}
        </Button>

        <p className="text-muted-foreground text-xs text-center">
          Goes straight to our engineering lead, not an inbox nobody reads.
        </p>
      </form>
    </div>
  );
};
