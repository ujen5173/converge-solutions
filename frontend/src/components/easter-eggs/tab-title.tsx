"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

import { findEgg } from "@/lib/eggs";

const AWAY = "🥚 come back — you were close";

/**
 * Swaps the tab title while the visitor is looking at another tab.
 *
 * The title is captured on each visibility change rather than once on mount:
 * a client-side navigation rewrites `document.title` after this component
 * mounts, so a value cached at mount would restore a stale page name. Reading
 * it at hide time means whatever is correct now is what comes back.
 *
 * `pathname` is a dependency purely to re-run the guard after a route change —
 * without it a tab hidden across a navigation could restore the wrong title.
 */
export const TabTitle = () => {
  const pathname = usePathname();

  useEffect(() => {
    let original: string | null = null;

    const onVisibility = () => {
      if (document.hidden) {
        original = document.title;
        document.title = AWAY;
      } else if (original) {
        document.title = original;
        original = null;
        findEgg("comeback");
      }
    };

    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      // Unmounting while hidden would otherwise strand the teaser as the title.
      if (original) document.title = original;
    };
  }, [pathname]);

  return null;
};
