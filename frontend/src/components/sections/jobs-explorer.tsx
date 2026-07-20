"use client";

import { Search, X } from "lucide-react";
import { useMemo, useState } from "react";

import { JobCard } from "@/components/sections/cards";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Job } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * Instant client-side job filtering: keyword search, department pills, and
 * type/location dropdowns no page reloads, with a friendly empty state.
 */
export function JobsExplorer({ jobs }: { jobs: Job[] }) {
  const [query, setQuery] = useState("");
  const [department, setDepartment] = useState<string | null>(null);
  const [type, setType] = useState("");
  const [location, setLocation] = useState("");

  const departments = useMemo(
    () => [...new Set(jobs.map((j) => j.department))].sort(),
    [jobs],
  );
  const types = useMemo(
    () => [...new Set(jobs.map((j) => j.type))].sort(),
    [jobs],
  );
  const locations = useMemo(
    () => [...new Set(jobs.map((j) => j.location))].sort(),
    [jobs],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return jobs.filter(
      (j) =>
        (!department || j.department === department) &&
        (!type || j.type === type) &&
        (!location || j.location === location) &&
        (!q ||
          j.title.toLowerCase().includes(q) ||
          j.summary.toLowerCase().includes(q) ||
          j.department.toLowerCase().includes(q)),
    );
  }, [jobs, query, department, type, location]);

  const grouped = departments
    .map((dept) => ({
      dept,
      jobs: filtered.filter((j) => j.department === dept),
    }))
    .filter((g) => g.jobs.length > 0);

  const hasFilters =
    query !== "" || department !== null || type !== "" || location !== "";
  const reset = () => {
    setQuery("");
    setDepartment(null);
    setType("");
    setLocation("");
  };

  const selectClasses =
    "border-input h-9 rounded-md border bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

  return (
    <div>
      {/* Controls */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-56">
            <Search className="top-1/2 left-3 absolute size-4 text-muted-foreground -translate-y-1/2 pointer-events-none" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search roles…"
              className="pl-9"
              aria-label="Search roles"
            />
          </div>
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className={selectClasses}
            aria-label="Filter by employment type"
          >
            <option value="">All types</option>
            {types.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <select
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className={selectClasses}
            aria-label="Filter by location"
          >
            <option value="">All locations</option>
            {locations.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setDepartment(null)}
            className={cn(
              "inline-flex items-center px-4 py-1.5 min-h-11 sm:min-h-9 border rounded-full font-medium text-sm transition-colors",
              !department
                ? "border-primary bg-primary text-white"
                : "hover:border-primary/50",
            )}
          >
            All departments ({jobs.length})
          </button>
          {departments.map((dept) => (
            <button
              key={dept}
              type="button"
              onClick={() => setDepartment((d) => (d === dept ? null : dept))}
              className={cn(
                "inline-flex items-center px-4 py-1.5 min-h-11 sm:min-h-9 border rounded-full font-medium text-sm transition-colors",
                department === dept
                  ? "border-primary bg-primary text-white"
                  : "hover:border-primary/50",
              )}
            >
              {dept} ({jobs.filter((j) => j.department === dept).length})
            </button>
          ))}
        </div>
      </div>

      {/* Result count */}
      <p className="mt-6 text-muted-foreground text-sm" aria-live="polite">
        {filtered.length === jobs.length
          ? `${jobs.length} open positions`
          : `${filtered.length} of ${jobs.length} positions match`}
        {hasFilters && (
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1 ml-3 font-medium text-primary hover:underline"
          >
            <X className="size-3" /> Clear filters
          </button>
        )}
      </p>

      {/* Results */}
      <div
        key={`${query}|${department}|${type}|${location}`}
        className="slide-in-from-bottom-2 space-y-10 mt-8 animate-in duration-300 fade-in"
      >
        {grouped.map(({ dept, jobs: deptJobs }) => (
          <div key={dept}>
            <h3 className="mb-4 font-mono font-medium text-muted-foreground text-xs uppercase tracking-[0.18em]">
              {dept} {deptJobs.length}{" "}
              {deptJobs.length === 1 ? "role" : "roles"}
            </h3>
            <div className="space-y-3">
              {deptJobs.map((job) => (
                <JobCard key={job.slug} job={job} />
              ))}
            </div>
          </div>
        ))}

        {filtered.length === 0 && (
          <div className="p-10 border border-dashed rounded-xl text-center">
            <p className="font-display font-semibold text-lg">
              No roles match those filters
            </p>
            <p className="mx-auto mt-2 max-w-sm text-muted-foreground text-sm">
              Try clearing a filter or introduce yourself anyway. We&apos;re
              always interested in meeting exceptional people.
            </p>
            <Button variant="outline" className="mt-5" onClick={reset}>
              Clear all filters
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
