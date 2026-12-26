import "server-only";
import { knownCode, messageFor } from "@/lib/reservations/messages";
import type { Failure } from "@/lib/reservations/types";

/*
 * The only file that talks to Supabase from the server. Two kinds of request:
 *   callDatabase   uses the secret key. For guests, who have no account. It never leaves the server.
 *   callAsStaff    uses the signed-in person's own session, so the database applies their role.
 * Plain HTTPS requests are enough here. Only the live-update connection in the browser needs a library.
 */

const url = process.env.SUPABASE_URL?.replace(/\/+$/, "");
const key = process.env.SUPABASE_SECRET_KEY;
const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY;

export const isConnected = Boolean(url && key);

export type Result<T> = { ok: true; data: T } | Failure;

export const failure = (code: string): Failure => ({ ok: false, code, message: messageFor(code) });

/** A key that must never reach a browser. Older projects use JWT keys, whose role is inside. */
export function isSecret(value: string) {
  if (value.startsWith("sb_secret_")) return true;
  if (!value.startsWith("eyJ")) return false;
  try {
    return JSON.parse(Buffer.from(value.split(".")[1], "base64url").toString()).role !== "anon";
  } catch {
    return true;
  }
}

/** What a staff screen needs for live updates. Null if the key is missing, or is a secret one by mistake. */
export const liveSettings = url && publishableKey && !isSecret(publishableKey) ? { url, key: publishableKey } : null;

function secretHeaders(): Record<string, string> {
  if (!key) return {}; // Not set up. The request functions below answer before sending anything.
  return {
    apikey: key,
    // Older projects have a service_role key (a JWT), which is also sent as a bearer token.
    ...(key.startsWith("eyJ") && { Authorization: `Bearer ${key}` }),
  };
}

const staffHeaders = (token: string) => ({ apikey: liveSettings?.key ?? key ?? "", Authorization: `Bearer ${token}` });

async function rpc<T>(name: string, args: Record<string, unknown>, headers: Record<string, string>): Promise<Result<T>> {
  if (!isConnected) return failure("NOT_CONNECTED");
  try {
    const response = await fetch(`${url}/rest/v1/rpc/${name}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(args),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    const text = await response.text();
    const body = text ? JSON.parse(text) : null;
    if (response.ok) return { ok: true, data: body as T };

    if (response.status === 401) return failure("SIGNED_OUT");
    // The function isn't there: the newest migration hasn't been run yet.
    if (body?.code === "PGRST202") return failure("NOT_SET_UP");
    const code = knownCode(String(body?.message ?? ""));
    // Unexpected errors go to the server log, without any guest details.
    if (!code) console.error(`[database] ${name} failed:`, response.status, body?.code ?? "", body?.message ?? "");
    return failure(code ?? "UNKNOWN");
  } catch (error) {
    console.error(`[database] ${name} could not be completed:`, error instanceof Error ? error.name : "error");
    return failure("UNREACHABLE");
  }
}

/** For guests: calls one of the database functions with the server's secret key. */
export const callDatabase = <T>(name: string, args: Record<string, unknown> = {}) => rpc<T>(name, args, secretHeaders());

/** For staff: calls a database function as the signed-in person. The database checks their role. */
export const callAsStaff = <T>(token: string, name: string, args: Record<string, unknown> = {}) => rpc<T>(name, args, staffHeaders(token));

/* ---------------------------------------------------------------- Accounts */

async function auth(path: string, method: string, headers: Record<string, string>, body?: unknown) {
  if (!isConnected) return null;
  try {
    const response = await fetch(`${url}/auth/v1/${path}`, {
      method,
      headers: { "Content-Type": "application/json", ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    const text = await response.text();
    return { status: response.status, ok: response.ok, body: text ? JSON.parse(text) : null };
  } catch {
    return null;
  }
}

export type Session = { access: string; refresh: string; expiresIn: number };

const toSession = (body: { access_token?: string; refresh_token?: string; expires_in?: number } | null): Session | null =>
  body?.access_token && body.refresh_token ? { access: body.access_token, refresh: body.refresh_token, expiresIn: body.expires_in ?? 3600 } : null;

export async function signInWithPassword(email: string, password: string) {
  const result = await auth("token?grant_type=password", "POST", secretHeaders(), { email, password });
  return result?.ok ? toSession(result.body) : null;
}

/** "rejected" means the person must sign in again. Null means Supabase couldn't be reached, so nothing is decided. */
export async function refreshSession(refresh: string): Promise<Session | "rejected" | null> {
  const result = await auth("token?grant_type=refresh_token", "POST", secretHeaders(), { refresh_token: refresh });
  if (!result || result.status >= 500 || result.status === 429) return null;
  return (result.ok && toSession(result.body)) || "rejected";
}

export async function endSession(access: string) {
  await auth("logout?scope=local", "POST", staffHeaders(access));
}

export async function changeOwnPassword(access: string, password: string): Promise<Result<null>> {
  const result = await auth("user", "PUT", staffHeaders(access), { password });
  if (!result) return failure("UNREACHABLE");
  if (result.ok) return { ok: true, data: null };
  return failure(result.status === 422 ? "WEAK_PASSWORD" : "SIGNED_OUT");
}

/* The next three use the secret key, so callers must check the person's role first. */

export async function createAccount(email: string, password: string): Promise<Result<string>> {
  const result = await auth("admin/users", "POST", secretHeaders(), { email, password, email_confirm: true });
  if (!result) return failure("UNREACHABLE");
  if (result.ok && result.body?.id) return { ok: true, data: result.body.id as string };
  if (result.body?.error_code === "email_exists") return failure("EMAIL_USED");
  if (result.body?.error_code === "weak_password") return failure("WEAK_PASSWORD");
  return failure("INVALID_DETAILS");
}

export async function deleteAccount(id: string) {
  await auth(`admin/users/${encodeURIComponent(id)}`, "DELETE", secretHeaders());
}

export async function setAccountPassword(id: string, password: string): Promise<Result<null>> {
  const result = await auth(`admin/users/${encodeURIComponent(id)}`, "PUT", secretHeaders(), { password });
  if (!result) return failure("UNREACHABLE");
  return result.ok ? { ok: true, data: null } : failure(result.body?.error_code === "weak_password" ? "WEAK_PASSWORD" : "INVALID_DETAILS");
}

/** Saves a dish photo and returns its public address. */
export async function uploadMenuImage(name: string, type: string, bytes: Uint8Array<ArrayBuffer>): Promise<Result<string>> {
  if (!isConnected) return failure("NOT_CONNECTED");
  try {
    const response = await fetch(`${url}/storage/v1/object/menu-images/${name}`, {
      method: "POST",
      headers: { ...secretHeaders(), "Content-Type": type, "Cache-Control": "max-age=31536000" },
      body: bytes,
      signal: AbortSignal.timeout(20_000),
    });
    if (response.ok) return { ok: true, data: `${url}/storage/v1/object/public/menu-images/${name}` };
    console.error("[storage] upload refused:", response.status);
  } catch {
    console.error("[storage] upload could not be completed");
  }
  return failure("UPLOAD_FAILED");
}
