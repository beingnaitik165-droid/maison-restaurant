"use client";

import { useSyncExternalStore } from "react";

const everyHalfMinute = (update: () => void) => {
  const timer = setInterval(update, 30_000);
  return () => clearInterval(timer);
};

/** Minutes since a ticket was sent. Turns red after 20. */
export function Waiting({ since }: { since: string }) {
  const minutes = useSyncExternalStore(everyHalfMinute, () => Math.max(0, Math.floor((Date.now() - Date.parse(since)) / 60_000)), () => null);
  if (minutes === null) return null;
  return <span className={minutes >= 20 ? "font-medium text-[#f0958c]" : "text-ivory-100/75"}>{minutes} min</span>;
}
