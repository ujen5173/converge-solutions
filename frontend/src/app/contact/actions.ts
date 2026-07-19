"use server";

import { postApi } from "@/lib/strapi";

export interface ContactFormState {
  status: "idle" | "success" | "error";
  message: string;
}

export async function submitContact(
  _prev: ContactFormState,
  formData: FormData
): Promise<ContactFormState> {
  const firstName = String(formData.get("firstName") ?? "").trim();
  const lastName = String(formData.get("lastName") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const company = String(formData.get("company") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();
  const source = String(formData.get("source") ?? "").trim();

  if (!firstName || !email || !message) {
    return {
      status: "error",
      message: "Please fill in your name, email, and message.",
    };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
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
