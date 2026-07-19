"use client";

import { RotateCw } from "lucide-react";
import { useState } from "react";

import type { TeamMember } from "@/lib/types";
import { cn } from "@/lib/utils";

function initials(name: string) {
  return name
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("");
}

/**
 * 3D flip card for team members: front shows who they are, the back flips
 * over to their bio and a personal hook. Hover-flips on desktop, tap-flips
 * on touch.
 */
export function TeamCard({ member }: { member: TeamMember }) {
  const [flipped, setFlipped] = useState(false);

  const onClick = () => {
    // Tap-to-flip for touch devices; desktop already flips on hover
    if (!window.matchMedia("(hover: hover)").matches) {
      setFlipped((f) => !f);
    }
  };

  return (
    <div
      className="group h-full min-h-80 cursor-pointer [perspective:1200px]"
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          setFlipped((f) => !f);
        }
      }}
      aria-label={`${member.name}, ${member.role} flip for bio`}
    >
      <div
        className={cn(
          "relative h-full transition-transform duration-600 ease-out [transform-style:preserve-3d]",
          "group-hover:[transform:rotateY(180deg)] group-focus-visible:[transform:rotateY(180deg)]",
          flipped && "[transform:rotateY(180deg)]",
        )}
      >
        {/* Front */}
        <div className="absolute inset-0 flex flex-col justify-center items-center bg-card p-6 border rounded-xl text-center [backface-visibility:hidden]">
          <span className="flex justify-center items-center rounded-full size-20 font-display font-bold text-white text-xl dark band-dark">
            {initials(member.name)}
          </span>
          <h3 className="mt-4 font-display font-semibold text-lg">
            {member.name}
          </h3>
          <p className="mt-0.5 font-medium text-primary text-sm">
            {member.role}
          </p>
          <span className="inline-flex items-center gap-1.5 mt-5 text-muted-foreground text-xs">
            <RotateCw className="size-3" />
            Flip for the story
          </span>
        </div>

        {/* Back */}
        <div className="absolute inset-0 flex flex-col p-6 border border-white/10 rounded-xl text-white dark band-dark [backface-visibility:hidden] [transform:rotateY(180deg)]">
          <div
            className="absolute inset-0 grid-overlay rounded-xl"
            aria-hidden="true"
          />
          <div className="relative flex flex-col h-full">
            <p className="font-display font-semibold text-electric text-sm">
              {member.name}
            </p>
            <p className="flex-1 mt-3 text-white/80 text-sm leading-6">
              {member.bio}
            </p>
            {member.funFact && (
              <p className="mt-4 pt-3 border-white/10 border-t text-white/60 text-xs italic leading-5">
                {member.funFact}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
