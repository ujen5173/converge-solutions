import { CalendarClock, FileText, Mail, Video } from "lucide-react";

import { Reveal } from "@/components/motion/reveal";

/**
 * How the interview itself runs — the logistics candidates ask about in the
 * first reply email. Deliberately concrete: which platform, who sends what,
 * and what arrives before the call.
 */

const STEPS = [
  {
    icon: Mail,
    title: "You get an invite link",
    text: "If your application moves forward, we email you a personal invite to workforge.team — the HR platform we run our hiring on. No account to create beforehand.",
  },
  {
    icon: CalendarClock,
    title: "You pick the slot",
    text: "Open the link and choose a time that actually suits you from our live availability. Need to move it later? Reschedule yourself from the same link.",
  },
  {
    icon: FileText,
    title: "The brief arrives first",
    text: "Ahead of the date you'll get the format, who you'll be meeting, and anything worth looking at beforehand. Nothing in the conversation is a surprise.",
  },
  {
    icon: Video,
    title: "We meet over video",
    text: "The call runs inside workforge.team — browser only, nothing to install. Joining details sit on the same invite, so there's no scramble on the day.",
  },
];

export const InterviewLogistics = () => {
  return (
    <section className="py-20">
      <div className="mx-auto px-4 sm:px-6 max-w-5xl">
        <Reveal className="max-w-2xl">
          <p className="font-mono font-medium text-primary text-xs uppercase tracking-[0.18em]">
            The interview
          </p>
          <h2 className="mt-3 font-display font-bold text-3xl text-balance tracking-tight">
            How and where we&apos;ll actually meet
          </h2>
          <p className="mt-4 text-muted-foreground leading-8">
            Scheduling and interviews both run on{" "}
            <span className="font-medium text-foreground">workforge.team</span>,
            so everything — your slot, the brief, and the call itself — lives
            behind one link.
          </p>
        </Reveal>

        <ol className="gap-5 grid sm:grid-cols-2 mt-12">
          {STEPS.map((step, i) => (
            <Reveal key={step.title} delay={i * 0.07} className="h-full">
              <li className="relative bg-card p-6 border hover:border-primary/35 rounded-xl h-full transition-colors duration-300">
                <span className="top-6 right-6 absolute font-mono font-medium text-muted-foreground/40 text-xs tabular-nums">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="inline-flex justify-center items-center bg-primary/10 rounded-lg size-10 text-primary">
                  <step.icon className="size-5" />
                </span>
                <h3 className="mt-4 font-display font-semibold">
                  {step.title}
                </h3>
                <p className="mt-2 text-muted-foreground text-sm leading-6">
                  {step.text}
                </p>
              </li>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
};
