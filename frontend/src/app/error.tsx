"use client";

import { RotateCcw, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";

/**
 * Route-level error boundary. The content getters swallow CMS failures by
 * design, so reaching this means something else threw — but without it the
 * visitor gets a blank page in production.
 */
const Error = ({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) => {
  useEffect(() => {
    // Server-side digest only; the message itself may name internals.
    console.error("[error-boundary]", error.digest ?? error.message);
  }, [error]);

  return (
    <section className="flex min-h-[70vh] items-center justify-center px-4 py-20">
      <div className="mx-auto max-w-md text-center">
        <span className="inline-flex size-14 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <TriangleAlert className="size-7" />
        </span>
        <h1 className="mt-6 font-display text-2xl font-bold tracking-tight">
          Something went wrong
        </h1>
        <p className="mt-3 text-muted-foreground leading-7">
          That page didn&apos;t load the way it should. Trying again usually
          sorts it — if it doesn&apos;t, we&apos;d like to know.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Button onClick={reset} size="lg">
            <RotateCcw className="size-4" />
            Try again
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/contact">Tell us about it</Link>
          </Button>
        </div>
      </div>
    </section>
  );
};

export default Error;
