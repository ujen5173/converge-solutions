import type { Metadata } from "next";

import { EggBoard } from "@/components/sections/egg-board";
import { PageHero } from "@/components/sections/page-hero";
import { Reveal } from "@/components/motion/reveal";
import { TOTAL } from "@/lib/eggs";

export const metadata: Metadata = {
  title: "The Hunt",
  description: `We hid ${TOTAL} things in this website. Find them all and skip a round of our interview process.`,
  // Findable, but it should not outrank a service page for anyone searching
  // for what we actually sell.
  robots: { index: false, follow: true },
};

export const revalidate = 60;

const HiddenPage = () => {
  return (
    <>
      <PageHero
        eyebrow="Hidden"
        title="We hid ten things in this website"
        text="Some are in the interface. Some are in files no browser renders. One is in a response header. Find all ten and you skip the first round of our interview process — we would rather hire the person who went looking."
      />

      <section className="py-20">
        <div className="mx-auto px-4 sm:px-6 max-w-6xl">
          <Reveal>
            <EggBoard />
          </Reveal>
        </div>
      </section>
    </>
  );
};

export default HiddenPage;
