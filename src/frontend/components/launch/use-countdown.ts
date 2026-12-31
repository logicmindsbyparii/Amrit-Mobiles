"use client";

import { useSyncExternalStore } from "react";

const subscribe = (onTick: () => void) => {
  const id = window.setInterval(onTick, 1000);
  return () => window.clearInterval(id);
};
const thisSecond = () => Math.floor(Date.now() / 1000);

/**
 * Seconds until an ISO moment, 0 once it has passed. Null in the server's HTML:
 * pages are cached, so only the visitor's browser knows the time.
 */
export function useSecondsUntil(iso: string): number | null {
  const now = useSyncExternalStore<number | null>(subscribe, thisSecond, () => null);
  return now === null ? null : Math.max(0, Math.floor(Date.parse(iso) / 1000) - now);
}

export function splitSeconds(total: number) {
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}
