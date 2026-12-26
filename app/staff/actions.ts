"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import type { SavedReservation } from "@/lib/reservations/types";
import { toPaise } from "@/lib/staff/format";
import { sendConfirmation } from "@/lib/server/email";
import { accessToken, asStaff, clearSession, saveSession } from "@/lib/server/staff";
import { callAsStaff, changeOwnPassword, endSession, signInWithPassword } from "@/lib/server/supabase";

/*
 * Server Actions can be called by anyone, so none of them trusts the page. Each one runs as the
 * signed-in person, and the database checks their role and every value before changing anything.
 */

/** Null means it worked. Otherwise a sentence to show. */
export type Outcome = { error?: string; done?: string } | null;

const text = (form: FormData, name: string, max = 200) => String(form.get(name) ?? "").trim().slice(0, max);

async function run(name: string, args: Record<string, unknown> = {}, done?: string): Promise<Outcome> {
  const result = await asStaff(name, args);
  // Refresh even after a refusal: usually someone else has just changed the same thing.
  refresh();
  return result.ok ? { done } : { error: result.message };
}

/* ---------------------------------------------------------------- Session */

export async function signIn(_: Outcome, form: FormData): Promise<Outcome> {
  const session = await signInWithPassword(text(form, "email", 254), String(form.get("password") ?? "").slice(0, 200));
  const me = session && (await callAsStaff(session.access, "me"));
  if (me && !me.ok && me.code === "NOT_SET_UP") return { error: me.message };
  // The same answer for a wrong password and for someone who isn't active staff, so nothing is given away.
  if (!session || !me?.ok || !me.data) return { error: "Those details don't match an active staff account." };
  await saveSession(session);
  redirect("/staff");
}

export async function signOut() {
  const token = await accessToken();
  if (token) await endSession(token);
  await clearSession();
  redirect("/staff");
}

export async function changePassword(_: Outcome, form: FormData): Promise<Outcome> {
  const next = String(form.get("password") ?? "");
  if (next.length < 10) return { error: "Use a longer password: at least 10 characters." };
  if (next !== String(form.get("repeat") ?? "")) return { error: "The two passwords don't match." };
  const token = await accessToken();
  if (!token) return { error: "Your session has ended. Please sign in again." };
  const result = await changeOwnPassword(token, next);
  return result.ok ? { done: "Your password has been changed." } : { error: result.message };
}

/* ---------------------------------------------------------------- Reservations and tables */

export async function saveReservation(_: Outcome, form: FormData): Promise<Outcome> {
  const id = text(form, "id", 36) || null;
  const result = await asStaff<SavedReservation>("save_reservation", {
    p_id: id,
    p_table: text(form, "table", 3),
    p_date: text(form, "date", 10) || null,
    p_time: text(form, "time", 5) || null,
    p_guests: Number(text(form, "guests", 2)) || null,
    p_name: text(form, "name", 80),
    p_phone: text(form, "phone", 20),
    p_email: text(form, "email", 254),
    p_requests: text(form, "requests", 500),
  });
  refresh();
  if (!result.ok) return { error: result.message };
  const emailed = !id && result.data.email ? await sendConfirmation(result.data) : false;
  return { done: `${result.data.reference} saved: ${result.data.tableId}, ${result.data.date} at ${result.data.time}.${emailed ? " Confirmation emailed." : ""}` };
}

export const setReservationStatus = async (_: Outcome, form: FormData) =>
  run("set_reservation_status", { p_id: text(form, "id", 36), p_status: text(form, "value", 20) });
export const checkIn = async (_: Outcome, form: FormData) => run("check_in", { p_id: text(form, "id", 36) });
export const setTableState = async (_: Outcome, form: FormData) => run("set_table_state", { p_table: text(form, "id", 3), p_state: text(form, "value", 20) });
export const releaseTable = async (_: Outcome, form: FormData) => run("release_table", { p_table: text(form, "id", 3) });

export async function seatReservation(_: Outcome, form: FormData): Promise<Outcome> {
  return run("seat_reservation", { p_id: text(form, "id", 36) });
}

export async function seatWalkIn(_: Outcome, form: FormData): Promise<Outcome> {
  return run("seat_walk_in", { p_table: text(form, "id", 3), p_guests: Number(text(form, "guests", 2)) || null, p_name: text(form, "name", 80) });
}

/* ---------------------------------------------------------------- Orders and kitchen */

export type CartLine = { itemId: string; sizeId?: string; extraIds: string[]; quantity: number; note: string };

export async function sendOrder(orderId: string, requestKey: string, lines: CartLine[]): Promise<Outcome> {
  // Only what the database needs. Prices are never taken from the device.
  const items = lines.slice(0, 60).map(({ itemId, sizeId, extraIds, quantity, note }) => ({ itemId, sizeId, extraIds, quantity, note: String(note).slice(0, 200) }));
  return run("send_order", { p_order: orderId, p_key: requestKey, p_items: items }, "Sent to the kitchen.");
}

export const advanceTicket = async (_: Outcome, form: FormData) => run("advance_ticket", { p_ticket: text(form, "id", 36), p_status: text(form, "value", 20) });
export const voidItem = async (_: Outcome, form: FormData) => run("void_item", { p_item: text(form, "id", 36), p_reason: text(form, "reason") });

/* ---------------------------------------------------------------- Bills */

const discountOf = (form: FormData) => {
  const typed = text(form, "discount", 12);
  const percent = form.get("discountType") !== "amount";
  return typed === ""
    ? { p_discount_percent: 0, p_discount_amount: 0 }
    : { p_discount_percent: percent ? Number(typed) : 0, p_discount_amount: percent ? 0 : (toPaise(typed) ?? -1) };
};

export type Amounts = { subtotal: number; discount: number; serviceCharge: number; taxPercent: number; cgst: number; sgst: number; roundOff: number; total: number };

/** The same calculation the bill will use, before anything is saved. */
export async function previewBill(form: FormData): Promise<{ amounts?: Amounts; error?: string }> {
  const result = await asStaff<Amounts>("bill_amounts", { p_order: text(form, "order", 36), ...discountOf(form), p_service: form.get("service") === "on" });
  return result.ok ? { amounts: result.data } : { error: result.message };
}

export async function createBill(_: Outcome, form: FormData): Promise<Outcome> {
  const result = await asStaff<string>("create_bill", {
    p_order: text(form, "order", 36),
    ...discountOf(form),
    p_reason: text(form, "reason"),
    p_service: form.get("service") === "on",
  });
  if (!result.ok) return { error: result.message };
  redirect(`/staff/bills/${result.data}`);
}

export async function recordPayment(_: Outcome, form: FormData): Promise<Outcome> {
  return run("record_payment", {
    p_bill: text(form, "bill", 36),
    p_key: text(form, "key", 36),
    p_method: text(form, "method", 10),
    p_amount: toPaise(text(form, "amount", 12)),
    p_reference: text(form, "reference", 60),
  }, "Payment recorded.");
}

export async function recordRefund(_: Outcome, form: FormData): Promise<Outcome> {
  return run("record_refund", {
    p_bill: text(form, "bill", 36),
    p_key: text(form, "key", 36),
    p_method: text(form, "method", 10),
    p_amount: toPaise(text(form, "amount", 12)),
    p_reference: text(form, "reference", 60),
    p_reason: text(form, "reason"),
  }, "Refund recorded.");
}

export const voidBill = async (_: Outcome, form: FormData) => run("void_bill", { p_bill: text(form, "id", 36), p_reason: text(form, "reason") });

/* ---------------------------------------------------------------- Shifts */

export const clockInOrOut = async (_: Outcome, form: FormData) => run(form.get("value") === "out" ? "clock_out" : "clock_in");

export const assignShift = async (_: Outcome, form: FormData) =>
  run("assign_shift", { p_staff: text(form, "staff", 36), p_date: text(form, "date", 10), p_shift: text(form, "shift", 10), p_on: form.get("value") === "on" });

export async function correctAttendance(_: Outcome, form: FormData): Promise<Outcome> {
  const typed = text(form, "out", 16);
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(typed)) return { error: "Choose the date and time they finished." };
  return run("correct_attendance", { p_id: text(form, "id", 36), p_out: `${typed}:00+05:30` }, "Corrected.");
}
