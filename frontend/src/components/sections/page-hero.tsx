import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { FloatingOrbs } from "@/components/motion/floating-orbs";
import { Magnetic } from "@/components/motion/magnetic";
import { Reveal } from "@/components/motion/reveal";
import { HeroShapes } from "@/components/three/hero-shapes";
import { cn } from "@/lib/utils";

/** Dark hero band used on all interior pages. */
export const PageHero = ({
  eyebrow,
  title,
  text,
  showCtas = false,
  children,
  className,
}: {
  eyebrow?: string;
  title: string;
  text?: string;
  showCtas?: boolean;
  children?: React.ReactNode;
  className?: string;
}) => {
  return (
    <section
      className={cn(
        "dark band-dark relative overflow-hidden pt-36 pb-20 text-white",
        className,
      )}
    >
      <div className="grid-overlay absolute inset-0" aria-hidden="true" />
      <FloatingOrbs />
      <HeroShapes className="opacity-80" />
      <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
        <Reveal>
          {eyebrow && (
            <p className="mb-4 font-mono text-xs font-medium tracking-[0.18em] text-electric uppercase">
              {eyebrow}
            </p>
          )}
          <h1 className="max-w-3xl font-display text-4xl font-bold tracking-tight text-balance sm:text-5xl">
            {title}
          </h1>
          {text && (
            <p className="mt-5 max-w-2xl text-lg leading-8 text-white/70">
              {text}
            </p>
          )}
        </Reveal>
        {showCtas && (
          <Reveal delay={0.15} className="mt-8 flex flex-wrap gap-4">
            <Magnetic>
              <Button asChild size="lg" className="shadow-glow">
                <Link href="/contact">
                  Book a Demo
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
            </Magnetic>
            <Magnetic>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white"
              >
                <Link href="/contact">Talk to an Expert</Link>
              </Button>
            </Magnetic>
          </Reveal>
        )}
        {children}
      </div>
    </section>
  );
};
