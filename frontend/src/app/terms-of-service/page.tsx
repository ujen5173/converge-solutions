import type { Metadata } from "next";

import { Markdown } from "@/components/markdown";
import { PageHero } from "@/components/sections/page-hero";
import { getTermsOfService } from "@/lib/content";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "Terms governing the use of the Converge Solutions website and services.",
};

const TermsOfServicePage = async () => {
  const page = await getTermsOfService();

  return (
    <>
      <PageHero
        eyebrow="Legal"
        title={page.title}
        text={`Last updated ${new Date(page.updatedDate).toLocaleDateString(
          "en-US",
          { month: "long", day: "numeric", year: "numeric" },
        )}`}
      />
      <section className="py-16">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <Markdown content={page.content} />
        </div>
      </section>
    </>
  );
};

export default TermsOfServicePage;
