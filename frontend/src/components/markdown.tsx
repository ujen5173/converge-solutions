import ReactMarkdown from "react-markdown";

import { cn } from "@/lib/utils";

/** Renders CMS markdown (articles, legal pages) with site typography. */
export function Markdown({
  content,
  className,
}: {
  content: string;
  className?: string;
}) {
  return (
    <div className={cn("prose-converge", className)}>
      <ReactMarkdown>{content}</ReactMarkdown>
    </div>
  );
}
