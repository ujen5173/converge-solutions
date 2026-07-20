import { CountUp } from "@/components/motion/count-up";
import { Reveal } from "@/components/motion/reveal";
import { StatsStream } from "@/components/three/stats-stream";
import type { Stat } from "@/lib/types";

/** Dark band of animated key figures over a drifting particle stream. */
export const StatsBand = ({ stats }: { stats: Stat[] }) => {
  return (
    <section className="dark band-dark relative overflow-hidden py-16 text-white">
      <StatsStream className="opacity-60" />
      <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid grid-cols-2 gap-10 lg:grid-cols-4">
          {stats.map((stat, i) => (
            <Reveal
              key={stat.label}
              delay={i * 0.08}
              variant="scale"
              className="text-center"
            >
              <p className="font-display text-4xl font-bold tracking-tight sm:text-5xl">
                <CountUp value={stat.value} className="text-gradient" />
              </p>
              <p className="mt-2 text-sm text-white/60">{stat.label}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
};
