import type { Metadata } from "next";

import { Reveal } from "@/components/motion/reveal";
import { CtaBand } from "@/components/sections/cta-band";
import { FaqAccordion } from "@/components/sections/faq-accordion";
import { PageHero } from "@/components/sections/page-hero";
import { getFaqItems } from "@/lib/content";
import { jsonLdScript } from "@/lib/utils";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "FAQ",
  description:
    "Answers to common questions about Converge Solutions' services, process, and pricing.",
};

const FaqPage = async () => {
  const faqs = await getFaqItems();
  const categories = [...new Set(faqs.map((f) => f.category))];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(jsonLd) }}
      />
      <PageHero
        eyebrow="FAQ"
        title="Frequently asked questions"
        text="Quick answers about our services, process, and pricing. If yours isn't here, we're one message away."
      />

      <section className="py-20">
        <div className="mx-auto px-4 sm:px-6 max-w-3xl">
          {categories.map((category) => (
            <Reveal key={category} className="mb-12">
              <h2 className="mb-2 font-display font-semibold text-primary text-sm uppercase tracking-widest">
                {category}
              </h2>
              <FaqAccordion
                faqs={faqs.filter((f) => f.category === category)}
              />
            </Reveal>
          ))}
        </div>
      </section>

      <CtaBand
        title="Still have questions?"
        text="Ask us directly we respond to every inquiry within one business day."
        buttonLabel="Ask Away"
      />
    </>
  );
};

export default FaqPage;
