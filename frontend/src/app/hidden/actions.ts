"use server";

import { looksAutomated } from "@/lib/bot-check";
import { INBOX, sendFormEmail } from "@/lib/email";
import { allowRequest } from "@/lib/rate-limit";

export interface SummitFormState {
  status: "idle" | "success" | "error";
  message: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Per-field caps. The browser's `maxlength` is advisory — this is a public
 * endpoint, and without a server-side cap one request can push an arbitrarily
 * large blob into the database.
 */
const LIMITS = {
  name: 100,
  email: 254,
  link: 300,
  role: 120,
  hardest: 120,
  wouldHide: 2000,
  runSummary: 2000,
} as const;

/**
 * Tighter than the contact form's five. Nobody legitimately finishes the hunt
 * twice in an hour, and this endpoint is reachable by anyone who reads the
 * action id out of the page payload — the completion state lives in
 * localStorage, so it is a client-side fact and cannot gate the server.
 */
const RATE_LIMIT = 2;
const RATE_WINDOW_MS = 60 * 60 * 1000;

const SUCCESS: SummitFormState = {
  status: "success",
  message: "You're through. Watch your inbox — a real person replies to these.",
};

export async function submitSummit(
  _prev: SummitFormState,
  formData: FormData,
): Promise<SummitFormState> {
  if (!(await allowRequest("summit", RATE_LIMIT, RATE_WINDOW_MS))) {
    return {
      status: "error",
      message:
        "We already have your claim. Give us a chance to read it before sending another.",
    };
  }

  // Reported as success on purpose: a bot that learns it was caught is a bot
  // whose author can tune around the check.
  if (looksAutomated(formData)) return SUCCESS;

  const field = (name: keyof typeof LIMITS) =>
    String(formData.get(name) ?? "")
      .trim()
      .slice(0, LIMITS[name]);

  const name = field("name");
  const email = field("email");
  const wouldHide = field("wouldHide");

  if (!name || !email || !wouldHide) {
    return {
      status: "error",
      message:
        "We need your name, your email, and the egg you'd have hidden — that last one is the interesting part.",
    };
  }
  if (!EMAIL_RE.test(email)) {
    return { status: "error", message: "Please enter a valid email address." };
  }

  const ok = await sendFormEmail({
    to: INBOX.careers,
    subject: `Summit egg claim — ${name}`,
    replyTo: email,
    fields: [
      ["Name", name],
      ["Email", email],
      ["Link", field("link")],
      ["Role", field("role")],
      ["Hardest egg", field("hardest")],
      ["Egg they'd hide", wouldHide],
      ["Run summary", field("runSummary")],
    ],
  });

  if (!ok) {
    return {
      status: "error",
      message:
        "Something broke on our end — which, given what you just did, you'll appreciate the irony of. Email careers@convergesolutions.com and quote CONVERGE-SUMMIT-0545.",
    };
  }
  return SUCCESS;
}
