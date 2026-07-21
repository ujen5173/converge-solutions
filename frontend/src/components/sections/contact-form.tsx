"use client";

import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Loader2, TriangleAlert } from "lucide-react";

import { submitContact, type ContactFormState } from "@/app/contact/actions";
import { BotFields } from "@/components/sections/bot-fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const initialState: ContactFormState = { status: "idle", message: "" };

const SOURCES = [
  "Search engine",
  "Referral",
  "LinkedIn",
  "Industry event",
  "AI assistant",
  "Other",
];

const Field = ({
  label,
  htmlFor,
  required,
  children,
}: {
  label: string;
  htmlFor: string;
  required?: boolean;
  children: React.ReactNode;
}) => {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium">
        {label}
        {required && <span className="ml-0.5 text-primary">*</span>}
      </label>
      {children}
    </div>
  );
};

export const ContactForm = () => {
  const [state, formAction, pending] = useActionState(
    submitContact,
    initialState,
  );
  // The project estimator links here with its selections already written out,
  // so the first message we receive says what the visitor is trying to build.
  const prefill = useSearchParams().get("message") ?? "";

  if (state.status === "success") {
    return (
      <div className="flex h-full min-h-72 flex-col items-center justify-center rounded-xl border bg-card p-8 text-center">
        <CheckCircle2 className="size-12 text-primary" />
        <h3 className="mt-4 font-display text-xl font-semibold">
          Message sent
        </h3>
        <p className="mt-2 max-w-sm text-muted-foreground">{state.message}</p>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-5">
      <BotFields />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="First name" htmlFor="firstName" required>
          <Input
            id="firstName"
            name="firstName"
            required
            autoComplete="given-name"
          />
        </Field>
        <Field label="Last name" htmlFor="lastName">
          <Input id="lastName" name="lastName" autoComplete="family-name" />
        </Field>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Email" htmlFor="email" required>
          <Input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
          />
        </Field>
        <Field label="Phone" htmlFor="phone">
          <Input id="phone" name="phone" type="tel" autoComplete="tel" />
        </Field>
      </div>
      <Field label="Company" htmlFor="company">
        <Input id="company" name="company" autoComplete="organization" />
      </Field>
      <Field label="How did you hear about us?" htmlFor="source">
        <select
          id="source"
          name="source"
          defaultValue=""
          className="border-input h-9 w-full rounded-md border bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <option value="" disabled>
            Select an option
          </option>
          {SOURCES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </Field>
      <Field label="How can we help?" htmlFor="message" required>
        <Textarea
          id="message"
          name="message"
          required
          rows={10}
          className="min-h-56"
          defaultValue={prefill}
          placeholder="Tell us about your project, challenge, or goal…"
        />
      </Field>

      {state.status === "error" && (
        <p className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          {state.message}
        </p>
      )}

      <Button
        type="submit"
        size="lg"
        disabled={pending}
        className="w-full sm:w-auto"
      >
        {pending && <Loader2 className="size-4 animate-spin" />}
        {pending ? "Sending…" : "Send Message"}
      </Button>
      <p className="text-xs text-muted-foreground">
        We respond to every inquiry within one business day.
      </p>
    </form>
  );
};
