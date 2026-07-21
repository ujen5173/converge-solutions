"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import posthog from "posthog-js";

const KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://us.i.posthog.com";

const CONSENT_KEY = "converge-analytics-consent";

type Consent = "granted" | "denied";

const readConsent = (): Consent | null => {
  try {
    const stored = window.localStorage.getItem(CONSENT_KEY);
    return stored === "granted" || stored === "denied" ? stored : null;
  } catch {
    // Private browsing or storage disabled — treat as undecided, which keeps
    // analytics in the cookieless mode below.
    return null;
  }
};

const PageViewTracker = () => {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (!KEY || !pathname) return;
    let url = window.origin + pathname;
    const qs = searchParams.toString();
    if (qs) url += `?${qs}`;
    posthog.capture("$pageview", { $current_url: url });
  }, [pathname, searchParams]);

  return null;
};

const ConsentBanner = ({
  onDecision,
}: {
  onDecision: (consent: Consent) => void;
}) => {
  return (
    <div
      role="dialog"
      aria-label="Cookie preferences"
      className="fixed inset-x-0 bottom-0 z-[60] p-4 sm:p-6"
    >
      <div className="mx-auto flex max-w-3xl flex-col gap-4 rounded-2xl border bg-card p-5 shadow-lg sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground leading-6">
          We&apos;d like to use analytics cookies to understand which pages are
          useful. Nothing is stored on your device unless you accept.
        </p>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={() => onDecision("denied")}
            className="rounded-md border px-4 py-2 text-sm font-medium transition-colors hover:bg-muted"
          >
            Decline
          </button>
          <button
            type="button"
            onClick={() => onDecision("granted")}
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            Accept
          </button>
        </div>
      </div>
    </div>
  );
};

/**
 * PostHog analytics, gated on consent.
 *
 * PostHog is initialised in `persistence: "memory"` — it sets no cookie and
 * writes nothing to localStorage, so page views are counted but no identifier
 * survives a reload and nobody is tracked across visits. That is what makes it
 * lawful to run before the visitor has answered: PECR and the ePrivacy
 * Directive gate *storing or reading data on the device*, not measurement
 * itself.
 *
 * On accept, persistence is upgraded in place to cookies + localStorage. On
 * decline, capturing stops entirely. Either way the answer is remembered so the
 * banner is asked once.
 *
 * No-op when `NEXT_PUBLIC_POSTHOG_KEY` is unset — the banner does not appear at
 * all, because there is nothing to consent to.
 */
export const Analytics = () => {
  const [consent, setConsent] = useState<Consent | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!KEY) return;

    const stored = readConsent();
    setConsent(stored);

    posthog.init(KEY, {
      api_host: HOST,
      capture_pageview: false, // captured manually on route change
      capture_pageleave: true,
      // Cookieless until told otherwise.
      persistence: stored === "granted" ? "localStorage+cookie" : "memory",
      // Opting out entirely rather than just not persisting, so a declined
      // visitor generates no requests at all.
      opt_out_capturing_by_default: stored === "denied",
    });

    setReady(true);
  }, []);

  const decide = useCallback((next: Consent) => {
    setConsent(next);
    try {
      window.localStorage.setItem(CONSENT_KEY, next);
    } catch {
      // Preference can't be remembered; honour it for this page load at least.
    }

    if (next === "granted") {
      posthog.set_config({ persistence: "localStorage+cookie" });
      posthog.opt_in_capturing();
    } else {
      posthog.opt_out_capturing();
      posthog.set_config({ persistence: "memory" });
    }
  }, []);

  if (!KEY) return null;

  return (
    <>
      {ready && consent !== "denied" && (
        <Suspense fallback={null}>
          <PageViewTracker />
        </Suspense>
      )}
      {ready && consent === null && <ConsentBanner onDecision={decide} />}
    </>
  );
};
