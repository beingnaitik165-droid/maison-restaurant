import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import starter from "@/lib/menu/starter.json";
import type { MenuCategory } from "@/lib/menu/types";
import { callDatabase, isConnected } from "./supabase";

/** Changing a dish in the admin area clears this at once, so guests always see today's menu. */
export const MENU_TAG = "menu";

export async function getPublicMenu(): Promise<MenuCategory[] | null> {
  "use cache";
  cacheTag(MENU_TAG);
  // Before the database is set up, show the opening menu. After that the database is the only source.
  if (!isConnected) {
    cacheLife("hours");
    return starter as MenuCategory[];
  }
  const result = await callDatabase<MenuCategory[]>("menu_json");
  if (result.ok && result.data.length > 0) {
    cacheLife("minutes");
    return result.data;
  }
  cacheLife("seconds");
  return result.ok || result.code === "NOT_SET_UP" ? (starter as MenuCategory[]) : null;
}
