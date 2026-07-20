import { Reveal } from "@/components/motion/reveal";
import { cn } from "@/lib/utils";

/** Numbered section heading "01 / Services" pattern from the reference sites. */
export const SectionHeading = ({
  index,
  eyebrow,
  title,
  intro,
  align = "left",
  variant = "up",
  className,
}: {
  index?: string;
  eyebrow?: string;
  title: string;
  intro?: string;
  align?: "left" | "center";
  variant?: "up" | "left" | "right" | "scale" | "blur";
  className?: string;
}) => {
  return (
    <Reveal
      variant={variant}
      className={cn(
        "mb-12",
        align === "center" && "mx-auto max-w-2xl text-center",
        className,
      )}
    >
      {(index || eyebrow) && (
        <p className="mb-3 font-mono font-medium text-primary text-xs uppercase tracking-[0.18em]">
          {index && <span className="opacity-60">{index} / </span>}
          {eyebrow}
        </p>
      )}
      <h2 className="font-display font-bold text-3xl sm:text-4xl text-balance tracking-tight">
        {title}
      </h2>
      {intro && (
        <p className="mt-4 max-w-2xl text-muted-foreground leading-7">
          {intro}
        </p>
      )}
    </Reveal>
  );
};
