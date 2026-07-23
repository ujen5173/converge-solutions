"use server";

import { looksAutomated } from "@/lib/bot-check";
import { INBOX, sendFormEmail } from "@/lib/email";
import { allowRequest } from "@/lib/rate-limit";

export interface ContactFormState {
  status: "idle" | "success" | "error";
  message: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Per-field caps. This is a public endpoint, so the browser's `maxlength` is
 * advisory only — without a server-side cap a single request can push an
 * arbitrarily large blob into the database.
 */
const LIMITS = {
  firstName: 100,
  lastName: 100,
  email: 254,
  phone: 40,
  company: 200,
  message: 5000,
  source: 100,
} as const;

/** Five messages an hour is far above genuine use and well below useful spam. */
const RATE_LIMIT = 5;
const RATE_WINDOW_MS = 60 * 60 * 1000;

const SUCCESS: ContactFormState = {
  status: "success",
  message:
    "Thanks for reaching out! We'll get back to you within one business day.",
};

export async function submitContact(
  _prev: ContactFormState,
  formData: FormData,
): Promise<ContactFormState> {
  if (!(await allowRequest("contact", RATE_LIMIT, RATE_WINDOW_MS))) {
    return {
      status: "error",
      message:
        "You've sent us a few messages already — give us a chance to reply before sending another.",
    };
  }

  // Reported as success on purpose: a bot that learns it was caught is a bot
  // whose author can tune around the check.
  if (looksAutomated(formData)) return SUCCESS;

  const field = (name: keyof typeof LIMITS) =>
    String(formData.get(name) ?? "")
      .trim()
      .slice(0, LIMITS[name]);

  const firstName = field("firstName");
  const lastName = field("lastName");
  const email = field("email");
  const phone = field("phone");
  const company = field("company");
  const message = field("message");
  const source = field("source");

  if (!firstName || !email || !message) {
    return {
      status: "error",
      message: "Please fill in your name, email, and message.",
    };
  }
  if (!EMAIL_RE.test(email)) {
    return { status: "error", message: "Please enter a valid email address." };
  }

  const fullName = `${firstName} ${lastName}`.trim();
  const ok = await sendFormEmail({
    to: INBOX.contact,
    subject: `New contact message — ${fullName}`,
    replyTo: email,
    fields: [
      ["Name", fullName],
      ["Email", email],
      ["Phone", phone],
      ["Company", company],
      ["Heard about us via", source],
      ["Message", message],
    ],
  });

  if (!ok) {
    return {
      status: "error",
      message:
        "We couldn't send your message right now. Please email us directly at hello@convergesolutions.com.",
    };
  }
  return SUCCESS;
}
