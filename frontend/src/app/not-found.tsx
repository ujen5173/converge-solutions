import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui/button";

const NotFound = () => {
  return (
    <section className="dark band-dark flex min-h-screen items-center justify-center text-white">
      <div className="grid-overlay absolute inset-0" aria-hidden="true" />
      <div className="relative px-4 text-center">
        <p className="font-display text-7xl font-bold text-gradient">404</p>
        <h1 className="mt-4 font-display text-2xl font-bold">
          This page doesn&apos;t exist
        </h1>
        <p className="mx-auto mt-2 max-w-sm text-white/60">
          The page you&apos;re looking for may have moved. Let&apos;s get you
          back on track.
        </p>
        <Button asChild size="lg" className="mt-8">
          <Link href="/">
            <ArrowLeft className="size-4" />
            Back to Home
          </Link>
        </Button>
      </div>
    </section>
  );
};

export default NotFound;
