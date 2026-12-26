"use client";

import { useCallback, useEffect, useState } from "react";
import type { Availability } from "@/lib/reservations/types";

const REFRESH_MS = 15_000;

/** Fewest and most guests at each table. */
export type TableSeats = Record<string, [number, number]>;

type Result = { slot: string; tables?: Availability; seats?: TableSeats | null; problem?: "not_connected" | "failed" };

/**
 * Live availability for one evening. Refreshes every 15 seconds while the page is visible,
 * and at once when the visitor returns to the tab or `refresh` is called.
 */
export function useAvailability(date: string, time: string) {
  const slot = `${date} ${time}`;
  const [result, setResult] = useState<Result | null>(null);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      if (document.hidden) return;
      try {
        const response = await fetch(`/api/availability?${new URLSearchParams({ date, time })}`, { signal: controller.signal });
        const body = await response.json();
        if (response.ok) setResult({ slot, tables: body.tables, seats: body.seats });
        else setResult({ slot, problem: body.code === "NOT_CONNECTED" ? "not_connected" : "failed" });
      } catch {
        if (!controller.signal.aborted) setResult({ slot, problem: "failed" });
      }
    };
    load();
    const timer = setInterval(load, REFRESH_MS);
    document.addEventListener("visibilitychange", load);
    return () => {
      controller.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", load);
    };
  }, [date, time, slot, nonce]);

  const current = result?.slot === slot ? result : null;
  return {
    tables: current?.tables ?? null,
    seats: result?.seats ?? null,
    state: !current ? ("loading" as const) : current.problem ?? ("ready" as const),
    refresh: useCallback(() => setNonce((value) => value + 1), []),
  };
}
