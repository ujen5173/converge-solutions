import type { TeamMember } from "@/lib/types";

function initials(name: string) {
  return name
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("");
}

/**
 * Leadership card.
 *
 * This used to be a 3D hover-flip. It looked impressive in isolation and was
 * awful in a grid: four cards spinning as the cursor crossed them, the bio
 * unreadable while it moved, and no way to see a name and its story at once.
 *
 * The replacement shows the whole person up front — name, role, bio, and hook
 * are all just there — so hover has nothing left to disclose and cannot reflow
 * the grid. What's left is a lift, a warmed border, and a hairline that draws
 * itself across the top edge: enough to confirm the pointer landed, not enough
 * to compete with the text. Everything is CSS, so the card stays a server
 * component and keyboard focus gets the identical treatment.
 */
export const TeamCard = ({ member }: { member: TeamMember }) => {
  console.log({ member });
  return (
    <article
      className="group relative flex flex-col bg-card p-6 border rounded-xl h-full
                 transition-[transform,border-color,box-shadow] duration-500 ease-out
                 hover:shadow-lg hover:border-primary/35 hover:-translate-y-1 motion-reduce:transform-none"
    >
      {/* Hairline accent that draws itself along the top edge on hover */}
      <span
        aria-hidden="true"
        className="top-0 left-6 absolute bg-linear-to-r from-electric to-violet-brand rounded-full w-0 h-px
                   transition-[width] duration-500 ease-out group-hover:w-[calc(100%-3rem)]"
      />

      <div className="flex items-center gap-4">
        <span
          aria-hidden="true"
          className="flex justify-center items-center rounded-full size-14 font-display font-semibold text-white text-base shrink-0 dark band-dark
                     transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:transform-none"
        >
          {initials(member.name)}
        </span>
        <div className="min-w-0">
          <h3 className="font-display font-semibold text-base leading-snug">
            {member.name}
          </h3>
          <p className="mt-0.5 text-primary text-sm">{member.role}</p>
        </div>
      </div>

      <p className="flex-1 mt-4 text-muted-foreground text-sm leading-6">
        {member.bio}
      </p>
      {member.funFact && (
        <p className="mt-4 pt-3 border-t text-muted-foreground/80 text-xs italic leading-5">
          {member.funFact}
        </p>
      )}
    </article>
  );
};
