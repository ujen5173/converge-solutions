"use server";

import { postApi } from "@/lib/strapi";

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

export async function submitContact(
  _prev: ContactFormState,
  formData: FormData,
): Promise<ContactFormState> {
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

  const ok = await postApi("contact-submissions", {
    firstName,
    lastName,
    email,
    phone,
    company,
    message,
    source,
  });

  if (!ok) {
    return {
      status: "error",
      message:
        "We couldn't send your message right now. Please email us directly at hello@convergesolutions.com.",
    };
  }
  return {
    status: "success",
    message:
      "Thanks for reaching out! We'll get back to you within one business day.",
  };
}
