import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { connection } from "next/server";
import type { Failure } from "@/lib/reservations/types";
import { can, type CAN, type Me } from "@/lib/staff/roles";
import { callAsStaff, failure, type Result, type Session } from "./supabase";

export const ACCESS_COOKIE = "maison_access";
export const REFRESH_COOKIE = "maison_refresh";
/** People sign in again each working day, even on a shared tablet. */
export const REFRESH_SECONDS = 12 * 60 * 60;

const OPTIONS = { httpOnly: true, sameSite: "lax", path: "/" } as const;

export function sessionCookies(session: Session, secure: boolean) {
  return [
    { name: ACCESS_COOKIE, value: session.access, ...OPTIONS, secure, maxAge: session.expiresIn },
    { name: REFRESH_COOKIE, value: session.refresh, ...OPTIONS, secure, maxAge: REFRESH_SECONDS },
  ];
}

export async function saveSession(session: Session) {
  const secure = (await headers()).get("x-forwarded-proto") === "https";
  const jar = await cookies();
  sessionCookies(session, secure).forEach((cookie) => jar.set(cookie));
}

export async function clearSession() {
  const jar = await cookies();
  for (const name of [ACCESS_COOKIE, REFRESH_COOKIE]) jar.set(name, "", { ...OPTIONS, maxAge: 0 });
}

export const accessToken = async () => (await cookies()).get(ACCESS_COOKIE)?.value;

/** Runs a database function as the signed-in person. */
export async function asStaff<T>(name: string, args: Record<string, unknown> = {}): Promise<Result<T>> {
  // Staff data is never prepared in advance: it is always read for this request.
  await connection();
  const token = await accessToken();
  return token ? callAsStaff<T>(token, name, args) : failure("SIGNED_OUT");
}

/** Who is signed in. The database only answers for active staff. Asked once per request. */
export const getMe = cache(async (): Promise<{ me: Me } | { problem: Failure | null }> => {
  const result = await asStaff<Me | null>("me");
  if (result.ok) return result.data ? { me: result.data } : { problem: null };
  return { problem: result.code === "SIGNED_OUT" ? null : result };
});

/** For pages: the person, or null if their role can't open this page. The layout shows the sign-in form. */
export async function allowed(what?: keyof typeof CAN) {
  const who = await getMe();
  return "me" in who && (!what || can(who.me.role, what)) ? who.me : null;
}
