import "server-only";
import { knownCode, messageFor } from "@/lib/reservations/messages";
import type { Failure } from "@/lib/reservations/types";

/*
 * The only file that talks to Supabase. It uses the project's secret key, which never leaves the server.
 * Plain HTTPS requests are enough here, so no extra package is needed.
 */

const url = process.env.SUPABASE_URL?.replace(/\/+$/, "");
const key = process.env.SUPABASE_SECRET_KEY;

export const isConnected = Boolean(url && key);

export const failure = (code: string): Failure => ({ ok: false, code, message: messageFor(code) });

function headers(): Record<string, string> {
  return {
    "Content-Type": "application/json",
    apikey: key!,
    // Older projects have a service_role key (a JWT), which is also sent as a bearer token.
    ...(key!.startsWith("eyJ") && { Authorization: `Bearer ${key}` }),
  };
}

/** Calls one of the database functions defined in supabase/migrations. */
export async function callDatabase<T>(name: string, args: Record<string, unknown>): Promise<{ ok: true; data: T } | Failure> {
  if (!isConnected) return failure("NOT_CONNECTED");
  try {
    const response = await fetch(`${url}/rest/v1/rpc/${name}`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify(args),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    const text = await response.text();
    const body = text ? JSON.parse(text) : null;
    if (response.ok) return { ok: true, data: body as T };

    const code = knownCode(String(body?.message ?? ""));
    // Unexpected errors go to the server log, without any guest details.
    if (!code) console.error(`[reservations] ${name} failed:`, response.status, body?.code ?? "", body?.message ?? "");
    return failure(code ?? "UNKNOWN");
  } catch (error) {
    console.error(`[reservations] ${name} could not be completed:`, error instanceof Error ? error.name : "error");
    return failure("UNREACHABLE");
  }
}

/** Checks an email and password with Supabase Auth. Returns a session token valid for about an hour. */
export async function signInWithPassword(email: string, password: string) {
  if (!isConnected) return null;
  try {
    const response = await fetch(`${url}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({ email, password }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) return null;
    const session = (await response.json()) as { access_token?: string; expires_in?: number };
    return session.access_token ? { token: session.access_token, expiresIn: session.expires_in ?? 3600 } : null;
  } catch {
    return null;
  }
}

/** Asks Supabase whose token this is. A forged or expired token returns null. */
export async function userIdFromToken(token: string) {
  if (!isConnected) return null;
  try {
    const response = await fetch(`${url}/auth/v1/user`, {
      headers: { apikey: key!, Authorization: `Bearer ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) return null;
    const user = (await response.json()) as { id?: string };
    return user.id ?? null;
  } catch {
    return null;
  }
}
