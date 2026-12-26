"use server";

import { cookies, headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { currentUserIsStaff, isStaffToken, STAFF_COOKIE } from "@/lib/server/staff";
import { callDatabase, signInWithPassword } from "@/lib/server/supabase";

const COOKIE_OPTIONS = { httpOnly: true, sameSite: "strict", path: "/admin" } as const;

export async function signIn(_: string | null, form: FormData): Promise<string | null> {
  const session = await signInWithPassword(String(form.get("email") ?? "").trim(), String(form.get("password") ?? ""));
  // The same answer for a wrong password and for someone who isn't staff, so nothing is given away.
  if (!session || !(await isStaffToken(session.token))) return "Those details don't match a staff account.";

  const https = (await headers()).get("x-forwarded-proto") === "https";
  (await cookies()).set(STAFF_COOKIE, session.token, { ...COOKIE_OPTIONS, secure: https, maxAge: session.expiresIn });
  redirect("/admin");
}

export async function signOut() {
  (await cookies()).set(STAFF_COOKIE, "", { ...COOKIE_OPTIONS, maxAge: 0 });
  redirect("/admin");
}

/** Every staff action checks the session again: a hidden button is not protection. */
async function requireStaff() {
  if (!(await currentUserIsStaff())) redirect("/admin");
}

export async function setReservationStatus(_: string | null, form: FormData): Promise<string | null> {
  await requireStaff();
  const status = String(form.get("status"));
  if (!["confirmed", "seated", "completed", "no_show", "cancelled"].includes(status)) return "Unknown status.";
  const result = await callDatabase("staff_set_status", { p_id: String(form.get("id")), p_status: status });
  revalidatePath("/admin");
  return result.ok ? null : result.message;
}

export async function setTableActive(_: string | null, form: FormData): Promise<string | null> {
  await requireStaff();
  const result = await callDatabase("staff_set_table", { p_table: String(form.get("table")), p_active: form.get("active") === "true" });
  revalidatePath("/admin");
  return result.ok ? null : result.message;
}
