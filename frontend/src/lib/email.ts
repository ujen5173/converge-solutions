import { Resend } from "resend";

/**
 * Transactional email for the public forms (contact, job application, summit).
 *
 * This replaces the old Strapi write path: submissions are delivered straight to
 * a human inbox as email — the CV and cover letter ride along as attachments —
 * so no visitor PII is warehoused anywhere. Everything here is server-only: it is
 * imported exclusively by `"use server"` action modules, and every value comes
 * from a non-`NEXT_PUBLIC_` env var, so the API key never reaches the browser.
 *
 * `sendFormEmail` returns a boolean, matching the old `postApi` contract: on any
 * failure (missing key, unverified domain, Resend down) it returns `false` and the
 * caller shows its "email us directly" fallback — a misconfigured mailer degrades
 * to a visible fallback rather than a silent drop or a 500.
 */

const apiKey = process.env.RESEND_API_KEY;
const resend = apiKey ? new Resend(apiKey) : null;

/**
 * Sender. MUST be an address on a domain verified in Resend (SPF/DKIM), or Resend
 * rejects the send. Defaults to the brand domain; override with FORM_FROM.
 */
const FROM = process.env.FORM_FROM ?? "Converge Solutions <forms@convergesolutions.com>";

/** Where each form's submissions land. Overridable so ops can re-route without a deploy. */
export const INBOX = {
  contact: process.env.CONTACT_INBOX ?? "hello@convergesolutions.com",
  careers: process.env.CAREERS_INBOX ?? "careers@convergesolutions.com",
} as const;

export interface FormAttachment {
  filename: string;
  content: Buffer;
}

export interface FormEmail {
  to: string;
  subject: string;
  /** Set to the submitter so a reply in the inbox goes straight back to them. */
  replyTo?: string;
  /** Ordered label/value pairs rendered into the email body. */
  fields: Array<[string, string]>;
  attachments?: FormAttachment[];
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Render label/value pairs to a readable plain-text and HTML body. */
function render(fields: Array<[string, string]>): { text: string; html: string } {
  const rows = fields.filter(([, value]) => value !== "");
  const text = rows.map(([label, value]) => `${label}:\n${value}`).join("\n\n");
  const html = `<div style="font-family:system-ui,sans-serif;font-size:14px;line-height:1.5">${rows
    .map(
      ([label, value]) =>
        `<p style="margin:0 0 12px"><strong>${escapeHtml(label)}</strong><br>${escapeHtml(
          value,
        ).replace(/\n/g, "<br>")}</p>`,
    )
    .join("")}</div>`;
  return { text, html };
}

export async function sendFormEmail(email: FormEmail): Promise<boolean> {
  if (!resend) {
    console.error(
      "[email] RESEND_API_KEY is not set — cannot deliver the form submission. " +
        "Set it (and a verified FORM_FROM domain) so the forms stop falling back to 'email us directly'.",
    );
    return false;
  }

  const { text, html } = render(email.fields);

  try {
    const { error } = await resend.emails.send({
      from: FROM,
      to: email.to,
      subject: email.subject,
      replyTo: email.replyTo,
      text,
      html,
      attachments: email.attachments?.map((a) => ({
        filename: a.filename,
        content: a.content,
      })),
    });
    if (error) {
      console.error("[email] Resend rejected the send", error);
      return false;
    }
    return true;
  } catch (error) {
    console.error("[email] failed to reach Resend", error);
    return false;
  }
}
