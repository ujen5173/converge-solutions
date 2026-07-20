"use client";

import { useRef } from "react";
import gsap from "gsap";

import { cn } from "@/lib/utils";

/**
 * 3D perspective tilt on hover with a cursor-tracking glare highlight.
 * No-ops on touch devices and under prefers-reduced-motion.
 */
export const TiltCard = ({
  children,
  className,
  max = 7,
}: {
  children: React.ReactNode;
  className?: string;
  max?: number;
}) => {
  const inner = useRef<HTMLDivElement>(null);

  const inert = () =>
    typeof window !== "undefined" &&
    (window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !window.matchMedia("(pointer: fine)").matches);

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = inner.current;
    if (!el || inert()) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    el.style.setProperty("--gx", `${nx * 100}%`);
    el.style.setProperty("--gy", `${ny * 100}%`);
    gsap.to(el, {
      rotateX: -(ny - 0.5) * max,
      rotateY: (nx - 0.5) * max,
      duration: 0.5,
      ease: "power2.out",
      transformPerspective: 900,
    });
  };

  const onLeave = () => {
    const el = inner.current;
    if (!el) return;
    gsap.to(el, {
      rotateX: 0,
      rotateY: 0,
      duration: 0.7,
      ease: "power3.out",
    });
  };

  return (
    <div
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      className={cn("h-full [perspective:900px]", className)}
    >
      <div
        ref={inner}
        className="group/tilt relative h-full will-change-transform [transform-style:preserve-3d]"
      >
        {children}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-xl opacity-0 transition-opacity duration-300 group-hover/tilt:opacity-100"
          style={{
            background:
              "radial-gradient(320px circle at var(--gx, 50%) var(--gy, 50%), rgba(120, 160, 255, 0.14), transparent 65%)",
          }}
        />
      </div>
    </div>
  );
};
