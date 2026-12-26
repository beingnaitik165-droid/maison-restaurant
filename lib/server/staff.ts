import "server-only";
import { cookies } from "next/headers";
import { callDatabase, userIdFromToken } from "./supabase";

export const STAFF_COOKIE = "maison_staff";

/** True only for a signed-in person who is also listed in the staff table. Checked on every request. */
export async function isStaffToken(token: string | undefined) {
  if (!token) return false;
  const userId = await userIdFromToken(token);
  if (!userId) return false;
  const result = await callDatabase<boolean>("is_staff", { p_user: userId });
  return result.ok && result.data === true;
}

export async function currentUserIsStaff() {
  return isStaffToken((await cookies()).get(STAFF_COOKIE)?.value);
}
