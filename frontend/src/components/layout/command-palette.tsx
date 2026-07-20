"use client";

import {
  ArrowRight,
  Briefcase,
  CornerDownLeft,
  FileText,
  HelpCircle,
  Layers,
  Search,
  Sparkles,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import type { SearchEntry, SearchGroup } from "@/lib/search-index";
import { cn } from "@/lib/utils";

/**
 * ⌘K command palette: one keystroke to anything on the site.
 *
 * The whole index ships with the page, so matching is synchronous — results
 * update within the same frame as the keystroke, with no request in the loop
 * and no loading state to design around.
 *
 * Scoring is deliberately simple rather than fuzzy. Fuzzy matching on a corpus
 * this small mostly produces confident-looking nonsense ("dvps" matching
 * "DevOps" is fine; matching "Delivered Value Per Sprint" is not). Substring
 * matching with positional weighting is predictable, and predictability is what
 * makes a palette feel fast.
 */

const GROUP_ORDER: SearchGroup[] = [
  "Pages",
  "Services",
  "Work",
  "Careers",
  "Articles",
  "Answers",
];

const GROUP_ICON: Record<SearchGroup, typeof Search> = {
  Pages: ArrowRight,
  Services: Layers,
  Work: Sparkles,
  Articles: FileText,
  Careers: Briefcase,
  Answers: HelpCircle,
};

/** Higher is better; 0 means no match. */
function score(entry: SearchEntry, query: string): number {
  const q = query.toLowerCase();
  const title = entry.title.toLowerCase();

  if (title === q) return 1000;
  if (title.startsWith(q)) return 900 - title.length;

  // A match at a word boundary is a much stronger signal than one buried
  // mid-word ("api" in "API Design" beats "api" in "Rapid Delivery").
  const wordStart = title.split(/\s+/).some((w) => w.startsWith(q));
  if (wordStart) return 700 - title.length;

  const inTitle = title.indexOf(q);
  if (inTitle >= 0) return 500 - inTitle;

  if (entry.subtitle.toLowerCase().includes(q)) return 200;
  if (entry.keywords.toLowerCase().includes(q)) return 150;
  if (entry.group.toLowerCase().includes(q)) return 100;
  return 0;
}

function rank(entries: SearchEntry[], query: string): SearchEntry[] {
  const q = query.trim();
  if (!q) {
    // Empty state: a useful starting menu rather than the whole index dumped
    // in source order.
    return entries.filter((e) => e.group === "Pages").slice(0, 6);
  }
  // Every whitespace-separated term has to hit something ("cloud nepal" should
  // not match a page that only mentions cloud).
  const terms = q.split(/\s+/);
  return entries
    .map((entry) => {
      let total = 0;
      for (const term of terms) {
        const s = score(entry, term);
        if (s === 0) return { entry, total: 0 };
        total += s;
      }
      return { entry, total };
    })
    .filter((r) => r.total > 0)
    .sort((a, b) => b.total - a.total)
    .slice(0, 12)
    .map((r) => r.entry);
}

export const CommandPalette = ({ entries }: { entries: SearchEntry[] }) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const router = useRouter();
  const listRef = useRef<HTMLDivElement>(null);

  const results = useMemo(() => rank(entries, query), [entries, query]);

  // Results reorder on every keystroke; the highlight has to follow, or Enter
  // fires whatever happened to be at the old index.
  useEffect(() => setActive(0), [query]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
        return;
      }
      // Bare "/" is the other convention people try, but only when they are not
      // already typing into something.
      const el = document.activeElement;
      const typing =
        el instanceof HTMLElement &&
        (el.tagName === "INPUT" ||
          el.tagName === "TEXTAREA" ||
          el.isContentEditable);
      if (e.key === "/" && !typing) {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const go = useCallback(
    (entry: SearchEntry) => {
      setOpen(false);
      setQuery("");
      router.push(entry.href);
    },
    [router],
  );

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (i + 1) % Math.max(results.length, 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i - 1 + results.length) % Math.max(results.length, 1));
    } else if (e.key === "Enter" && results[active]) {
      e.preventDefault();
      go(results[active]);
    }
  };

  // Keep the highlighted row in view when arrowing past the fold.
  useEffect(() => {
    listRef.current
      ?.querySelector('[data-active="true"]')
      ?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const grouped = GROUP_ORDER.map((group) => ({
    group,
    items: results.filter((r) => r.group === group),
  })).filter((g) => g.items.length > 0);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 bg-white/5 hover:bg-white/10 px-3 py-1.5 border border-white/10 rounded-lg text-white/60 hover:text-white/90 text-sm transition-colors"
        aria-label="Search the site"
      >
        <Search className="size-3.5" />
        <span className="hidden xl:inline">Search…</span>
        <kbd className="hidden xl:inline bg-white/10 px-1.5 py-0.5 border border-white/10 rounded font-mono text-[10px]">
          ⌘K
        </kbd>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          showCloseButton={false}
          // Top-anchored rather than centred: a palette that jumps to the
          // vertical middle as results grow and shrink is disorienting.
          className="top-[12vh] bottom-auto sm:max-w-xl"
          onKeyDown={onKeyDown}
        >
          <DialogTitle className="sr-only">Search</DialogTitle>
          <DialogDescription className="sr-only">
            Search pages, services, work, articles, and open roles.
          </DialogDescription>

          <div className="flex items-center gap-3 px-4 border-b">
            <Search className="size-4 text-muted-foreground shrink-0" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search pages, work, articles, roles…"
              aria-label="Search query"
              className="bg-transparent py-4 w-full text-sm outline-none placeholder:text-muted-foreground"
            />
            <kbd className="hidden sm:inline bg-muted px-1.5 py-0.5 border rounded font-mono text-[10px] text-muted-foreground">
              esc
            </kbd>
          </div>

          <div ref={listRef} className="p-2 max-h-[52vh] overflow-y-auto">
            {grouped.length === 0 ? (
              <p className="px-3 py-10 text-muted-foreground text-sm text-center">
                Nothing matches “{query}”. Try a service, a technology, or a
                role.
              </p>
            ) : (
              grouped.map(({ group, items }) => {
                const Icon = GROUP_ICON[group];
                return (
                  <div key={group} className="mb-1">
                    <p className="px-3 pt-2 pb-1 font-mono font-medium text-[10px] text-muted-foreground uppercase tracking-[0.16em]">
                      {group}
                    </p>
                    {items.map((entry) => {
                      const index = results.indexOf(entry);
                      const on = index === active;
                      return (
                        <button
                          key={entry.id}
                          type="button"
                          data-active={on}
                          onMouseMove={() => setActive(index)}
                          onClick={() => go(entry)}
                          className={cn(
                            "flex items-center gap-3 px-3 py-2.5 rounded-lg w-full text-left transition-colors",
                            on ? "bg-muted" : "hover:bg-muted/60",
                          )}
                        >
                          <Icon
                            className={cn(
                              "size-4 shrink-0",
                              on ? "text-primary" : "text-muted-foreground",
                            )}
                          />
                          <span className="min-w-0 grow">
                            <span className="block text-sm truncate">
                              {entry.title}
                            </span>
                            <span className="block text-muted-foreground text-xs truncate">
                              {entry.subtitle}
                            </span>
                          </span>
                          {on && (
                            <CornerDownLeft className="size-3.5 text-muted-foreground shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                );
              })
            )}
          </div>

          <div className="flex items-center gap-4 bg-muted/40 px-4 py-2.5 border-t text-[11px] text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <kbd className="bg-background px-1 py-0.5 border rounded font-mono">
                ↑↓
              </kbd>
              navigate
            </span>
            <span className="flex items-center gap-1.5">
              <kbd className="bg-background px-1 py-0.5 border rounded font-mono">
                ↵
              </kbd>
              open
            </span>
            <span className="hidden sm:flex items-center gap-1.5">
              <kbd className="bg-background px-1 py-0.5 border rounded font-mono">
                /
              </kbd>
              search from anywhere
            </span>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};
