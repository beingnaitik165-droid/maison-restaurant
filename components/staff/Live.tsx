"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const CHECK_MS = 20_000;
const CHECK_WHEN_LIVE_MS = 60_000;
const RENEW_MS = 40 * 60_000;

/**
 * Keeps every staff screen current. The database announces "something changed" over Supabase Realtime and the
 * page asks for fresh data. If that connection isn't available, the page checks every 20 seconds instead.
 */
export function Live() {
  const router = useRouter();
  const [live, setLive] = useState(false);

  useEffect(() => {
    let client: SupabaseClient | null = null;
    let stopped = false;
    let soon: ReturnType<typeof setTimeout> | undefined;
    // Several changes usually arrive together (order, items, table). One refresh covers them.
    const update = () => {
      clearTimeout(soon);
      soon = setTimeout(() => !document.hidden && router.refresh(), 250);
    };

    const token = async () => {
      const response = await fetch("/staff/live-token");
      return response.ok ? ((await response.json()) as { url: string; key: string; token: string } | null) : null;
    };

    const connect = async () => {
      const access = await token().catch(() => null);
      if (!access || stopped) return;
      const { createClient } = await import("@supabase/supabase-js");
      if (stopped) return;
      client = createClient(access.url, access.key, { auth: { persistSession: false, autoRefreshToken: false } });
      await client.realtime.setAuth(access.token);
      client
        .channel("staff", { config: { private: true } })
        .on("broadcast", { event: "changed" }, update)
        .subscribe((status) => {
          setLive(status === "SUBSCRIBED");
          if (status === "SUBSCRIBED") update();
        });
    };
    connect();

    const renew = setInterval(async () => {
      const access = await token().catch(() => null);
      if (access && client) client.realtime.setAuth(access.token);
    }, RENEW_MS);
    document.addEventListener("visibilitychange", update);
    window.addEventListener("online", update);

    return () => {
      stopped = true;
      clearTimeout(soon);
      clearInterval(renew);
      document.removeEventListener("visibilitychange", update);
      window.removeEventListener("online", update);
      client?.removeAllChannels();
    };
  }, [router]);

  useEffect(() => {
    const timer = setInterval(() => !document.hidden && router.refresh(), live ? CHECK_WHEN_LIVE_MS : CHECK_MS);
    return () => clearInterval(timer);
  }, [live, router]);

  return (
    <span className="flex items-center gap-2 text-sm text-ivory-100/70" title={live ? "Changes appear at once" : "Checking for changes every 20 seconds"}>
      <span aria-hidden="true" className={`h-2 w-2 rounded-full ${live ? "bg-[var(--status-available)]" : "bg-gold-300"}`} />
      {live ? "Live" : "Every 20 s"}
    </span>
  );
}
