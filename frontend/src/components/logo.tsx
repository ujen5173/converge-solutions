import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={cn("h-8 w-8", className)}
    >
      <defs>
        <linearGradient id="cs-grad" x1="0" y1="0" x2="32" y2="32">
          <stop offset="0%" stopColor="#3B82F6" />
          <stop offset="100%" stopColor="#8B5CF6" />
        </linearGradient>
      </defs>
      {/* Three paths converging on a single node */}
      <path
        d="M4 6 L22 16 M4 16 L22 16 M4 26 L22 16"
        stroke="url(#cs-grad)"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="24.5" cy="16" r="4" fill="url(#cs-grad)" />
      <circle cx="24.5" cy="16" r="1.6" fill="#fff" />
    </svg>
  );
}

export function Logo({
  className,
  textClassName,
}: {
  className?: string;
  textClassName?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      <span
        className={cn(
          "font-display text-lg font-bold tracking-tight leading-none",
          textClassName
        )}
      >
        Converge
        <span className="ml-1.5 font-normal opacity-70">Solutions</span>
      </span>
    </span>
  );
}
