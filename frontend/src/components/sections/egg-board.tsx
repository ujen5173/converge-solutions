"use client";

import { useState } from "react";
import { Check, Lock } from "lucide-react";

import { EGGS, redeem, TOTAL } from "@/lib/eggs";
import { useEggs } from "@/lib/use-eggs";
import { SummitForm } from "@/components/sections/summit-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/**
 * The hunt board: every egg, locked or found, with progress.
 *
 * Locked rows show the hint and nothing else — the name would give several of
 * them away outright. Found rows swap in the name and how it was done, so the
 * page doubles as a record of the visitor's own run.
 *
 * Renders the all-locked state on the server (progress lives in localStorage,
 * which the server can't see) and fills in on hydration. That is why the
 * counter starts at zero for a beat rather than flashing wrong numbers.
 */
export const EggBoard = () => {
  const found = useEggs();
  const [word, setWord] = useState("");
  const [note, setNote] = useState<string | null>(null);

  const complete = found.length === TOTAL;
  const pct = Math.round((found.length / TOTAL) * 100);

  const onRedeem = (event: React.FormEvent) => {
    event.preventDefault();
    const egg = redeem(word);
    setNote(
      egg ? `Unlocked — ${egg.name}` : `Not one of ours: "${word.trim()}"`,
    );
    if (egg) setWord("");
  };

  return (
    <div className="mx-auto max-w-3xl">
      {/* Once complete the summit owns the top of the page: it carries its own
          heading, the run report, and the claim form. The board below stays as
          the record of what each egg was. */}
      {complete ? (
        <SummitForm />
      ) : (
        <>
          <div className="flex items-baseline justify-between gap-4">
            <p className="font-mono text-sm text-muted-foreground">
              <span className="text-2xl font-medium text-foreground">
                {found.length}
              </span>
              <span className="mx-1">/</span>
              {TOTAL} found
            </p>
          </div>

          <div
            role="progressbar"
            aria-valuenow={found.length}
            aria-valuemin={0}
            aria-valuemax={TOTAL}
            aria-label="Easter eggs found"
            className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted"
          >
            <div
              className="h-full rounded-full bg-primary transition-all duration-700"
              style={{ width: `${pct}%` }}
            />
          </div>

          <form onSubmit={onRedeem} className="mt-8 flex gap-2">
            <Input
              value={word}
              onChange={(event) => {
                setWord(event.target.value);
                setNote(null);
              }}
              placeholder="Found a passphrase? Redeem it here"
              aria-label="Passphrase"
              autoComplete="off"
              spellCheck={false}
              className="font-mono"
            />
            <Button type="submit" disabled={!word.trim()}>
              Unlock
            </Button>
          </form>

          {note && (
            <p
              role="status"
              className="mt-3 font-mono text-sm text-muted-foreground"
            >
              {note}
            </p>
          )}
        </>
      )}

      <ol className="mt-10 space-y-3">
        {EGGS.map((egg, i) => {
          const got = found.includes(egg.id);
          return (
            <li
              key={egg.id}
              className={`flex gap-4 rounded-xl border p-5 transition-colors ${
                got ? "border-primary/30 bg-primary/5" : "border-border bg-card"
              }`}
            >
              <span
                aria-hidden="true"
                className={`mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full text-xs ${
                  got
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {got ? (
                  <Check className="size-4" />
                ) : (
                  <Lock className="size-3" />
                )}
              </span>
              <div className="min-w-0">
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                  {String(i + 1).padStart(2, "0")}
                  {egg.passphrase && " · passphrase"}
                </p>
                <p className="mt-1 font-display font-semibold">
                  {got ? egg.name : "Locked"}
                </p>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">
                  {got ? egg.solution : egg.hint}
                </p>
              </div>
            </li>
          );
        })}
      </ol>

      <p className="mt-10 text-center text-xs text-muted-foreground">
        Progress is kept in this browser only — nothing about your run is sent
        to us. Clearing site data resets the board.
      </p>
    </div>
  );
};
