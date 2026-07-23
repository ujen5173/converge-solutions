"use server";

import { looksAutomated } from "@/lib/bot-check";
import { INBOX, sendFormEmail, type FormAttachment } from "@/lib/email";
import { allowRequest } from "@/lib/rate-limit";

export interface ApplicationFormState {
  status: "idle" | "success" | "error";
  message: string;
  /** Field name that failed validation, so the client can highlight it. */
  field?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** 10MB — comfortably above any real CV, low enough to reject a mistake. */
const MAX_BYTES = 10 * 1024 * 1024;

/**
 * Per-field caps. Same reasoning as the file checks below: the modal's
 * `maxlength` is a convenience, but this endpoint is public and has to bound
 * its own input.
 */
const LIMITS = {
  jobTitle: 200,
  jobSlug: 200,
  fullName: 100,
  email: 254,
  notes: 5000,
} as const;

const ACCEPTED = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

function checkFile(file: File | null, label: string, required: boolean) {
  if (!file || file.size === 0) {
    return required ? `Please attach your ${label}.` : null;
  }
  if (file.size > MAX_BYTES) {
    return `Your ${label} is over 10MB — please attach a smaller file.`;
  }
  if (!ACCEPTED.includes(file.type)) {
    return `Your ${label} must be a PDF or Word document.`;
  }
  return null;
}

/**
 * Tighter than the contact form: every application writes two files to disk, so
 * an unthrottled loop here fills storage, not just a table.
 */
const RATE_LIMIT = 3;
const RATE_WINDOW_MS = 60 * 60 * 1000;

const SUCCESS: ApplicationFormState = {
  status: "success",
  message:
    "Your application is in. We read every one and reply either way, usually within three working days.",
};

/**
 * Job application intake.
 *
 * Validation is duplicated from the modal on purpose: the client checks are a
 * convenience, but this is a public endpoint and has to hold the line on its
 * own — especially on file size and type, where the client check is trivially
 * bypassed.
 */
export async function submitApplication(
  _prev: ApplicationFormState,
  formData: FormData,
): Promise<ApplicationFormState> {
  if (!(await allowRequest("application", RATE_LIMIT, RATE_WINDOW_MS))) {
    return {
      status: "error",
      message:
        "You've submitted a few applications already. If something went wrong, email careers@convergesolutions.com and we'll sort it out.",
    };
  }

  // Before any upload: an automated submission must never reach the point of
  // writing a file to disk.
  if (looksAutomated(formData)) return SUCCESS;

  const get = (k: keyof typeof LIMITS) =>
    String(formData.get(k) ?? "")
      .trim()
      .slice(0, LIMITS[k]);
  const file = (k: string) => {
    const value = formData.get(k);
    return value instanceof File ? value : null;
  };

  const jobTitle = get("jobTitle");
  const jobSlug = get("jobSlug");
  const fullName = get("fullName");
  const email = get("email");
  const notes = get("notes");
  const cv = file("cv");
  const coverLetter = file("coverLetter");

  if (!fullName) {
    return {
      status: "error",
      message: "We need a name to call you by.",
      field: "fullName",
    };
  }
  if (!EMAIL_RE.test(email)) {
    return {
      status: "error",
      message: "Enter an email address we can reply to.",
      field: "email",
    };
  }

  const cvError = checkFile(cv, "CV", true);
  if (cvError) return { status: "error", message: cvError, field: "cv" };

  const coverError = checkFile(coverLetter, "cover letter", false);
  if (coverError) {
    return { status: "error", message: coverError, field: "coverLetter" };
  }

  const failure: ApplicationFormState = {
    status: "error",
    message:
      "We couldn't submit your application right now. Please email it to careers@convergesolutions.com and we'll pick it up from there.",
  };

  // The validated files become email attachments. Read them into buffers here —
  // the size cap above already bounds how much we pull into memory.
  const attachments: FormAttachment[] = [
    { filename: cv!.name, content: Buffer.from(await cv!.arrayBuffer()) },
  ];
  if (coverLetter?.size) {
    attachments.push({
      filename: coverLetter.name,
      content: Buffer.from(await coverLetter.arrayBuffer()),
    });
  }

  const ok = await sendFormEmail({
    to: INBOX.careers,
    subject: `Job application — ${jobTitle || jobSlug || "General"} — ${fullName}`,
    replyTo: email,
    fields: [
      ["Applicant", fullName],
      ["Email", email],
      ["Position", jobTitle],
      ["Job slug", jobSlug],
      ["Notes", notes],
    ],
    attachments,
  });

  if (!ok) return failure;

  return SUCCESS;
}
