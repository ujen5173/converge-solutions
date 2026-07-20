import type { Metadata } from "next";

import { CtaBand } from "@/components/sections/cta-band";
import { PageHero } from "@/components/sections/page-hero";
import { PortfolioExplorer } from "@/components/sections/portfolio-explorer";
import { getProjects, getServices } from "@/lib/content";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Portfolio",
  description:
    "Client success stories from Converge Solutions measurable results across logistics, healthcare, retail, finance, manufacturing, and energy.",
};

const PortfolioPage = async () => {
  const [projects, services] = await Promise.all([
    getProjects(),
    getServices(),
  ]);

  return (
    <>
      <PageHero
        eyebrow="Portfolio"
        title="Work that moved the needle"
        text="Every engagement here shipped, scaled, and produced results our clients can put a number on. Explore the stories behind them."
        showCtas
      />

      <section className="py-20">
        <div className="mx-auto px-4 sm:px-6 max-w-6xl">
          <PortfolioExplorer projects={projects} services={services} />
        </div>
      </section>

      <CtaBand
        title="Your project could be next"
        text="The best case studies start with a hard problem. Bring us yours."
      />
    </>
  );
};

export default PortfolioPage;
