import Link from "next/link";
import { ArrowRight, ArrowUpRight, Calendar, Clock, MapPin } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Icon } from "@/components/icon";
import { TiltCard } from "@/components/motion/tilt-card";
import type { Article, Job, Project, Service } from "@/lib/types";

export function ServiceCard({ service }: { service: Service }) {
  return (
    <Link href={`/services/${service.slug}`} className="group block h-full">
      <TiltCard>
        <Card className="h-full transition-all duration-300 group-hover:border-primary/40 group-hover:shadow-lg">
        <CardContent className="flex h-full flex-col p-6">
          <span className="mb-4 inline-flex size-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Icon name={service.icon} className="size-5" />
          </span>
          <h3 className="font-display text-lg font-semibold tracking-tight">
            {service.name}
          </h3>
          <p className="mt-2 flex-1 text-sm leading-6 text-muted-foreground">
            {service.excerpt}
          </p>
          <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-primary">
            Learn more
            <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        </CardContent>
        </Card>
      </TiltCard>
    </Link>
  );
}

export function ProjectCard({ project }: { project: Project }) {
  return (
    <Link href={`/portfolio/${project.slug}`} className="group block h-full">
      <TiltCard>
        <Card className="h-full overflow-hidden transition-all duration-300 group-hover:border-primary/40 group-hover:shadow-lg">
        {/* Abstract gradient banner in lieu of project photography */}
        <div className="dark band-dark relative flex h-36 items-end overflow-hidden p-5">
          <div className="grid-overlay absolute inset-0" aria-hidden="true" />
          <p className="relative font-display text-xl font-bold tracking-tight text-white/90">
            {project.client}
          </p>
          <ArrowUpRight className="absolute top-4 right-4 size-5 text-white/40 transition-all group-hover:text-white" />
        </div>
        <CardContent className="p-6">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{project.industry}</Badge>
            <span className="text-xs text-muted-foreground">{project.year}</span>
          </div>
          <h3 className="mt-3 font-display text-lg font-semibold tracking-tight">
            {project.title}
          </h3>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            {project.summary}
          </p>
        </CardContent>
        </Card>
      </TiltCard>
    </Link>
  );
}

export function ArticleCard({ article }: { article: Article }) {
  return (
    <Link href={`/blog/${article.slug}`} className="group block h-full">
      <TiltCard>
        <Card className="h-full transition-all duration-300 group-hover:border-primary/40 group-hover:shadow-lg">
        <CardContent className="flex h-full flex-col p-6">
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            {article.category && (
              <Badge variant="secondary">{article.category.name}</Badge>
            )}
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3" />
              {article.readingTime} min read
            </span>
          </div>
          <h3 className="mt-3 font-display text-lg font-semibold tracking-tight text-balance">
            {article.title}
          </h3>
          <p className="mt-2 flex-1 text-sm leading-6 text-muted-foreground">
            {article.excerpt}
          </p>
          <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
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
}

export function JobCard({ job }: { job: Job }) {
  const isNew =
    Date.now() - new Date(job.postedDate).getTime() < 45 * 24 * 3600 * 1000;
  return (
    <Link href={`/careers/${job.slug}`} className="group block">
      <Card className="transition-all duration-300 group-hover:border-primary/40 group-hover:shadow-md">
        <CardContent className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-display font-semibold tracking-tight">
              {job.title}
              {isNew && (
                <Badge className="ml-2 bg-primary/10 text-primary">New</Badge>
              )}
            </h3>
            <p className="mt-1 line-clamp-1 text-sm text-muted-foreground">
              {job.summary}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2 text-xs">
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
}
