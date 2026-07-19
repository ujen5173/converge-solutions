import { Reveal } from "@/components/motion/reveal";
import { cn } from "@/lib/utils";

/** Client wordmarks strip text-treated logos of portfolio clients. */
const CLIENTS = [
  {
    name: "HIMALAYAN",
    suffix: "United Bank",
    style: "font-sans font-bold tracking-widest",
  },
  {
    name: "IronPeak",
    suffix: "Fitness",
    style: "font-display font-bold italic",
  },
  {
    name: "Meridian",
    suffix: "Logistics",
    style: "font-display font-bold tracking-tight",
  },
  {
    name: "NORTHGATE",
    suffix: "Health",
    style: "font-sans font-semibold tracking-widest",
  },
  { name: "Atlas", suffix: "Retail", style: "font-display font-bold italic" },
  {
    name: "FinEdge",
    suffix: "Capital",
    style: "font-sans font-bold tracking-tight",
  },
  {
    name: "bluepeak",
    suffix: "",
    style: "font-display font-semibold lowercase tracking-wide",
  },
  {
    name: "VERIDIAN",
    suffix: "Energy",
    style: "font-sans font-medium tracking-[0.2em]",
  },
];

export function LogoStrip({
  label = "Trusted by teams at",
}: {
  label?: string;
}) {
  const doubled = [...CLIENTS, ...CLIENTS];
  return (
    <section className="py-10 border-border/70 border-b marquee-paused">
      <Reveal>
        <p className="font-medium text-muted-foreground text-xs text-center uppercase tracking-widest">
          {label}
        </p>
        <div className="mt-6 overflow-hidden marquee-mask">
          <div className="flex items-center gap-14 opacity-55 grayscale w-max marquee-track marquee-slow">
            {doubled.map((c, i) => (
              <span
                key={`${c.name}-${i}`}
                aria-hidden={i >= CLIENTS.length}
                className={cn(
                  "text-foreground text-lg whitespace-nowrap select-none",
                  c.style,
                )}
              >
                {c.name}
                {c.suffix && (
                  <span className="opacity-70 ml-1 font-normal text-sm">
                    {c.suffix}
                  </span>
                )}
              </span>
            ))}
          </div>
        </div>
      </Reveal>
    </section>
  );
}
