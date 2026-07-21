import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Clock,
  MapPin,
} from "lucide-react";
import Link from "next/link";

import { TiltCard } from "@/components/motion/tilt-card";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { Article, Job, Project } from "@/lib/types";

export const ProjectCard = ({ project }: { project: Project }) => {
  return (
    <Link href={`/portfolio/${project.slug}`} className="group block h-full">
      <TiltCard>
        <Card className="group-hover:shadow-lg p-0 group-hover:border-primary/40 h-full overflow-hidden transition-all duration-300">
          {/* Abstract gradient banner in lieu of project photography */}
          <div className="relative flex items-end p-5 h-36 overflow-hidden dark band-dark">
            <div className="absolute inset-0 grid-overlay" aria-hidden="true" />
            <p className="relative font-display font-bold text-white/90 text-xl tracking-tight">
              {project.client}
            </p>
            <ArrowUpRight className="top-4 right-4 absolute size-5 text-white/40 group-hover:text-white transition-all" />
          </div>
          <CardContent className="p-6">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary">{project.industry}</Badge>
              <span className="text-muted-foreground text-xs">
                {project.year}
              </span>
            </div>
            <h3 className="mt-3 font-display font-semibold group-hover:text-primary text-lg tracking-tight transition-colors duration-300">
              {project.title}
            </h3>
            <p className="mt-2 text-muted-foreground text-sm leading-6">
              {project.summary}
            </p>
            {/* Lead with the outcome it's the reason the case study exists */}
            {project.results.length > 0 && (
              <div className="flex items-baseline gap-2 mt-4 pt-4 border-t">
                <span className="font-display font-bold text-gradient text-xl">
                  {project.results[0].value}
                </span>
                <span className="text-muted-foreground text-xs leading-5">
                  {project.results[0].label}
                </span>
              </div>
            )}
          </CardContent>
        </Card>
      </TiltCard>
    </Link>
  );
};

export const ArticleCard = ({ article }: { article: Article }) => {
  return (
    <Link href={`/blog/${article.slug}`} className="group block h-full">
      <TiltCard>
        <Card className="group-hover:shadow-lg group-hover:border-primary/40 h-full transition-all duration-300">
          <CardContent className="flex flex-col p-6 h-full">
            <div className="flex items-center gap-3 text-muted-foreground text-xs">
              {article.category && (
                <Badge variant="secondary">{article.category.name}</Badge>
              )}
              <span className="inline-flex items-center gap-1">
                <Clock className="size-3" />
                {article.readingTime} min read
              </span>
            </div>
            <h3 className="mt-3 font-display font-semibold text-lg text-balance tracking-tight">
              {article.title}
            </h3>
            <p className="flex-1 mt-2 text-muted-foreground text-sm leading-6">
              {article.excerpt}
            </p>
            <div className="flex justify-between items-center mt-4 text-muted-foreground text-xs">
              <span>{article.author?.name}</span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="size-3" />
                {new Date(article.publishedDate).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </span>
            </div>
          </CardContent>
        </Card>
      </TiltCard>
    </Link>
  );
};

export const JobCard = ({ job }: { job: Job }) => {
  const isNew =
    Date.now() - new Date(job.postedDate).getTime() < 45 * 24 * 3600 * 1000;
  return (
    <Link href={`/careers/${job.slug}`} className="group block">
      <Card className="group-hover:shadow-md group-hover:border-primary/40 transition-all duration-300">
        <CardContent className="flex sm:flex-row flex-col sm:justify-between sm:items-center gap-3 p-5">
          <div>
            <h3 className="font-display font-semibold tracking-tight">
              {job.title}
              {isNew && (
                <Badge className="bg-primary/10 ml-2 text-primary">New</Badge>
              )}
            </h3>
            <p className="mt-1 text-muted-foreground text-sm line-clamp-1">
              {job.summary}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs shrink-0">
            <Badge variant="secondary">{job.type}</Badge>
            <span className="inline-flex items-center gap-1 text-muted-foreground">
              <MapPin className="size-3" />
              {job.location}
            </span>
            <ArrowRight className="ml-1 size-4 text-primary transition-transform group-hover:translate-x-0.5" />
          </div>
        </CardContent>
      </Card>
    </Link>
  );
};
