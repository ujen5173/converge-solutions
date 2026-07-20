import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Icon } from "@/components/icon";
import { Reveal } from "@/components/motion/reveal";
import { CtaBand } from "@/components/sections/cta-band";
import { PageHero } from "@/components/sections/page-hero";
import { ProjectEstimator } from "@/components/sections/project-estimator";
import { Card, CardContent } from "@/components/ui/card";
import { getServices } from "@/lib/content";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Services",
  description:
    "Custom software development, IT consulting, cloud solutions, and digital transformation four practices, one accountable partner.",
};

const ServicesPage = async () => {
  const services = await getServices();

  return (
    <>
      <PageHero
        eyebrow="Services"
        title="Four practices, one accountable partner"
        text="Each practice stands on its own. Combined, they cover the full journey from idea to operation strategy, build, migration, and transformation."
        showCtas
      />

      <section className="py-20">
        <div className="space-y-8 mx-auto px-4 sm:px-6 max-w-6xl">
          {services.map((service, i) => (
            <Reveal key={service.slug} delay={i * 0.05}>
              <Link href={`/services/${service.slug}`} className="group block">
                <Card className="group-hover:shadow-lg group-hover:border-primary/40 overflow-hidden transition-all group-hover:-translate-y-0.5 duration-300">
                  <CardContent className="gap-8 grid lg:grid-cols-[1fr_1.1fr] p-8">
                    <div>
                      <div className="flex items-center gap-4">
                        <span className="inline-flex justify-center items-center bg-primary/10 rounded-xl size-12 text-primary">
                          <Icon name={service.icon} className="size-6" />
                        </span>
                        <span className="font-display font-medium text-primary/60 text-sm tracking-widest">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                      </div>
                      <h2 className="mt-5 font-display font-bold text-2xl tracking-tight">
                        {service.name}
                      </h2>
                      <p className="mt-1.5 font-medium text-primary text-sm">
                        {service.tagline}
                      </p>
                      <p className="mt-3 text-muted-foreground leading-7">
                        {service.excerpt}
                      </p>
                      <span className="inline-flex items-center gap-1.5 mt-5 font-medium text-primary text-sm">
                        Explore {service.name}
                        <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                      </span>
                    </div>
                    <ul className="content-center gap-3 grid sm:grid-cols-2">
                      {service.benefits.slice(0, 4).map((benefit) => (
                        <li
                          key={benefit.title}
                          className="bg-muted/40 p-4 border rounded-lg"
                        >
                          <Icon
                            name={benefit.icon}
                            className="size-4 text-primary"
                          />
                          <p className="mt-2 font-medium text-sm">
                            {benefit.title}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      <ProjectEstimator />

      <CtaBand
        title="Not sure which service fits?"
        text="Most engagements start with a short conversation and a discovery sprint. Tell us the problem we'll recommend the lightest path to solving it."
      />
    </>
  );
};

export default ServicesPage;
