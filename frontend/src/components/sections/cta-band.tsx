import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { Magnetic } from "@/components/motion/magnetic";
import { Reveal } from "@/components/motion/reveal";
import { CtaWave } from "@/components/three/cta-wave";
import { Button } from "@/components/ui/button";

/** Dark closing call-to-action band "Move forward with confidence" pattern. */
export const CtaBand = ({
  title = "Ready to build what's next?",
  text = "Tell us where your business needs to go. We'll help you get there with technology that works and a team that delivers.",
  buttonLabel = "Start the Conversation",
  buttonHref = "/contact",
}: {
  title?: string;
  text?: string;
  buttonLabel?: string;
  buttonHref?: string;
}) => {
  return (
    <section className="relative py-24 overflow-hidden text-white dark band-dark">
      <div className="absolute inset-0 grid-overlay" aria-hidden="true" />
      <CtaWave className="opacity-70" />
      <div className="relative mx-auto px-4 sm:px-6 max-w-3xl text-center">
        <Reveal>
          <h2 className="font-display font-bold text-3xl sm:text-4xl text-balance tracking-tight">
            {title}
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-white/70 leading-7">
            {text}
          </p>
          <Magnetic className="mt-8">
            <Button asChild size="lg" className="shadow-glow">
              <Link href={buttonHref}>
                {buttonLabel}
                <ArrowRight className="size-4" />
              </Link>
            </Button>
          </Magnetic>
        </Reveal>
      </div>
    </section>
  );
};
