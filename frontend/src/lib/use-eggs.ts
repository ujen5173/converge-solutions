"use client";

import { useSyncExternalStore } from "react";

import { getFound, getServerFound, subscribe } from "./eggs";

/**
 * React binding for the egg store.
 *
 * Split out of `eggs.ts` so that module stays importable from server
 * components: Next refuses any server-reachable module that imports a React
 * hook, even one it never calls. Everything stateful still lives in the store —
 * this is only the subscription.
 */
export const useEggs = (): readonly string[] =>
  useSyncExternalStore(subscribe, getFound, getServerFound);
