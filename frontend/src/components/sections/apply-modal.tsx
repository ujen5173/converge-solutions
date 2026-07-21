"use client";

import {
  CalendarCheck,
  ExternalLink,
  FileText,
  Loader2,
  PartyPopper,
  Send,
  TriangleAlert,
  Upload,
  X,
} from "lucide-react";
import { useActionState, useId, useRef, useState } from "react";

import {
  submitApplication,
  type ApplicationFormState,
} from "@/app/careers/actions";
import { BotFields } from "@/components/sections/bot-fields";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

/**
 * Job application modal.
 *
 * Deliberately short. Applying used to be a `mailto:` link, and the first
 * replacement swung too far the other way — three steps of portfolio links,
 * years-of-experience chips, and notice periods, all of which are already on
 * the CV or belong in the interview. What's left is the CV itself, an optional
 * cover letter, and room to say anything else.
 */

const initialState: ApplicationFormState = { status: "idle", message: "" };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ACCEPT = ".pdf,.doc,.docx";
const MAX_BYTES = 10 * 1024 * 1024;

function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * File field. The native control is kept in the DOM (so the form submits it
 * normally and `required` semantics stay honest) but visually replaced — the
 * default "Choose file / no file chosen" gives no room for the filename, size,
 * or a way to change your mind.
 */
const FileField = ({
  name,
  label,
  hint,
  required,
  error,
  id,
}: {
  name: string;
  label: string;
  hint: string;
  required?: boolean;
  error?: string;
  id: string;
}) => {
  const ref = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [tooBig, setTooBig] = useState(false);

  const clear = () => {
    setFile(null);
    setTooBig(false);
    if (ref.current) ref.current.value = "";
  };

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="font-medium text-sm">
        {label}
        {required && <span className="ml-0.5 text-primary">*</span>}
        {!required && (
          <span className="ml-1.5 font-normal text-muted-foreground text-xs">
            optional
          </span>
        )}
      </label>

      <input
        ref={ref}
        id={id}
        name={name}
        type="file"
        accept={ACCEPT}
        className="sr-only"
        onChange={(e) => {
          const picked = e.target.files?.[0] ?? null;
          setTooBig(!!picked && picked.size > MAX_BYTES);
          setFile(picked);
        }}
      />

      {file ? (
        <div
          className={cn(
            "flex items-center gap-3 p-3 border rounded-xl",
            tooBig ? "border-destructive/50 bg-destructive/5" : "bg-card",
          )}
        >
          <FileText
            className={cn(
              "size-4 shrink-0",
              tooBig ? "text-destructive" : "text-primary",
            )}
          />
          <div className="min-w-0 grow">
            <p className="text-sm truncate">{file.name}</p>
            <p
              className={cn(
                "text-xs",
                tooBig ? "text-destructive" : "text-muted-foreground",
              )}
            >
              {formatSize(file.size)}
              {tooBig && " — over the 10MB limit"}
            </p>
          </div>
          <button
            type="button"
            onClick={clear}
            aria-label={`Remove ${file.name}`}
            className="hover:bg-muted p-1 rounded-md text-muted-foreground hover:text-foreground transition-colors shrink-0"
          >
            <X className="size-4" />
          </button>
        </div>
      ) : (
        <label
          htmlFor={id}
          className={cn(
            "flex items-center gap-3 bg-card hover:bg-muted/50 p-3 border border-dashed hover:border-primary/40 rounded-xl transition-colors duration-300 cursor-pointer",
            error && "border-destructive/50",
          )}
        >
          <Upload className="size-4 text-muted-foreground shrink-0" />
          <span className="text-muted-foreground text-sm">{hint}</span>
        </label>
      )}

      {error && (
        <p className="flex items-center gap-1.5 text-destructive text-xs">
          <TriangleAlert className="size-3 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
};

export const ApplyModal = ({
  jobTitle,
  jobSlug,
  children,
}: {
  jobTitle: string;
  jobSlug: string;
  children: React.ReactNode;
}) => {
  const [open, setOpen] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, formAction, pending] = useActionState(
    submitApplication,
    initialState,
  );
  const uid = useId();
  const id = (name: string) => `${uid}-${name}`;

  const done = state.status === "success";

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    const form = e.currentTarget;
    const data = new FormData(form);
    const next: Record<string, string> = {};

    if (!String(data.get("fullName") ?? "").trim()) {
      next.fullName = "We need a name to call you by.";
    }
    if (!EMAIL_RE.test(String(data.get("email") ?? "").trim())) {
      next.email = "Enter an email address we can reply to.";
    }
    const cv = data.get("cv");
    if (!(cv instanceof File) || cv.size === 0) {
      next.cv = "Please attach your CV.";
    } else if (cv.size > MAX_BYTES) {
      next.cv = "Your CV is over 10MB — please attach a smaller file.";
    }

    setErrors(next);
    if (Object.keys(next).length > 0) e.preventDefault();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>

      <DialogContent className="sm:max-w-lg">
        {done ? (
          <div className="p-8 sm:p-10 text-center">
            <span className="inline-flex justify-center items-center bg-primary/10 rounded-full size-14 text-primary">
              <PartyPopper className="size-7" />
            </span>
            <DialogTitle className="mt-5 text-xl">
              Application received
            </DialogTitle>
            <DialogDescription className="mx-auto mt-2 max-w-sm leading-6">
              {state.message}
            </DialogDescription>
            <div className="bg-muted/60 mt-6 p-4 border rounded-xl text-left">
              <p className="flex items-center gap-2 font-display font-semibold text-sm">
                <CalendarCheck className="size-4 text-primary" />
                What happens next
              </p>
              <p className="mt-2 text-muted-foreground text-sm leading-6">
                If there&apos;s a fit, we&apos;ll email you an invite to{" "}
                <a
                  href="https://workforge.team"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-primary hover:underline underline-offset-4"
                >
                  workforge.team
                  <ExternalLink className="size-3" />
                </a>{" "}
                where you pick an interview slot that suits you. Everything runs
                over video, and the brief arrives before the call.
              </p>
            </div>
            <Button
              onClick={() => setOpen(false)}
              size="lg"
              className="mt-6 w-full sm:w-auto"
            >
              Done
            </Button>
          </div>
        ) : (
          <>
            <div className="px-6 sm:px-8 pt-6 sm:pt-8 pb-5 border-b">
              <p className="font-mono font-medium text-primary text-[11px] uppercase tracking-[0.18em]">
                Applying for
              </p>
              <DialogTitle className="mt-1 pr-8 text-xl">
                {jobTitle}
              </DialogTitle>
              <DialogDescription className="mt-2">
                Attach your CV and tell us anything you&apos;d like us to know.
                That&apos;s it.
              </DialogDescription>
            </div>

            <form
              action={formAction}
              onSubmit={onSubmit}
              noValidate
              className="flex flex-col min-h-0 grow"
            >
              <BotFields />
              <input type="hidden" name="jobTitle" value={jobTitle} />
              <input type="hidden" name="jobSlug" value={jobSlug} />

              <div className="space-y-5 px-6 sm:px-8 py-6 overflow-y-auto">
                <div className="gap-5 grid sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label
                      htmlFor={id("fullName")}
                      className="font-medium text-sm"
                    >
                      Full name<span className="ml-0.5 text-primary">*</span>
                    </label>
                    <Input
                      id={id("fullName")}
                      name="fullName"
                      autoComplete="name"
                      aria-invalid={!!errors.fullName}
                    />
                    {errors.fullName && (
                      <p className="flex items-center gap-1.5 text-destructive text-xs">
                        <TriangleAlert className="size-3 shrink-0" />
                        {errors.fullName}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <label
                      htmlFor={id("email")}
                      className="font-medium text-sm"
                    >
                      Email<span className="ml-0.5 text-primary">*</span>
                    </label>
                    <Input
                      id={id("email")}
                      name="email"
                      type="email"
                      autoComplete="email"
                      aria-invalid={!!errors.email}
                    />
                    {errors.email && (
                      <p className="flex items-center gap-1.5 text-destructive text-xs">
                        <TriangleAlert className="size-3 shrink-0" />
                        {errors.email}
                      </p>
                    )}
                  </div>
                </div>

                <FileField
                  id={id("cv")}
                  name="cv"
                  label="CV"
                  hint="Attach a PDF or Word document"
                  required
                  error={
                    errors.cv ??
                    (state.field === "cv" ? state.message : undefined)
                  }
                />

                <FileField
                  id={id("coverLetter")}
                  name="coverLetter"
                  label="Cover letter"
                  hint="Attach one if you'd like — we read them"
                  error={
                    state.field === "coverLetter" ? state.message : undefined
                  }
                />

                <div className="space-y-1.5">
                  <label htmlFor={id("notes")} className="font-medium text-sm">
                    Anything else we should know?
                    <span className="ml-1.5 font-normal text-muted-foreground text-xs">
                      optional
                    </span>
                  </label>
                  <Textarea
                    id={id("notes")}
                    name="notes"
                    rows={5}
                    placeholder="Links to your work, availability, questions about the role — whatever's useful."
                  />
                </div>

                <p className="bg-muted/50 p-3.5 border rounded-xl text-muted-foreground text-xs leading-5">
                  Interviews are scheduled and held on{" "}
                  <a
                    href="https://workforge.team"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-primary hover:underline underline-offset-4"
                  >
                    workforge.team
                    <ExternalLink className="size-3" />
                  </a>
                  . If you move forward we&apos;ll send you an invite link to
                  pick your own slot.
                </p>

                {state.status === "error" && !state.field && (
                  <p className="flex items-start gap-2 bg-destructive/5 p-3 border border-destructive/30 rounded-md text-destructive text-sm">
                    <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                    {state.message}
                  </p>
                )}
              </div>

              <div className="flex justify-end bg-muted/40 px-6 sm:px-8 py-4 border-t">
                <Button
                  type="submit"
                  disabled={pending}
                  className="shadow-glow w-full sm:w-auto"
                >
                  {pending ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Send className="size-4" />
                  )}
                  {pending ? "Sending…" : "Submit application"}
                </Button>
              </div>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};
