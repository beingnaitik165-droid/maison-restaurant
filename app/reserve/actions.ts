"use server";

import { isRealDate, SLOTS } from "@/lib/reservations/config";
import type { Failure, ReservationResult, SavedReservation } from "@/lib/reservations/types";
import { sendConfirmation } from "@/lib/server/email";
import { callDatabase, failure } from "@/lib/server/supabase";

/* Server Actions can be called by anyone, so every value is checked here and again in the database. */

const read = (form: FormData, name: string, max: number) => {
  const value = form.get(name);
  return typeof value === "string" ? value.trim().slice(0, max) : "";
};

const validSlot = (date: string, time: string) => isRealDate(date) && (SLOTS as readonly string[]).includes(time);

export async function createReservation(form: FormData): Promise<ReservationResult> {
  // A field people never see. Only automated spam fills it in.
  if (read(form, "website", 200)) return failure("INVALID_DETAILS");

  const date = read(form, "date", 10);
  const time = read(form, "time", 5);
  const guests = Number(read(form, "guests", 2));
  const table = read(form, "table", 3);
  const name = read(form, "name", 80);
  const email = read(form, "email", 254);
  const phone = read(form, "phone", 20);

  if (!validSlot(date, time)) return failure("INVALID_TIME");
  if (!/^T\d{2}$/.test(table)) return failure("UNKNOWN_TABLE");
  if (!Number.isInteger(guests) || name.length < 2 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !/^[0-9+() .-]{7,20}$/.test(phone)) {
    return failure("INVALID_DETAILS");
  }

  const result = await callDatabase<SavedReservation>("create_reservation", {
    p_table: table,
    p_date: date,
    p_time: time,
    p_guests: guests,
    p_name: name,
    p_email: email,
    p_phone: phone,
    p_requests: read(form, "requests", 500),
  });
  if (!result.ok) return result;
  // Success means the database handed back a saved row, nothing less.
  if (!result.data?.reference) return failure("UNREACHABLE");

  return { ok: true, reservation: result.data, emailed: await sendConfirmation(result.data) };
}

type ManageResult = { ok: true; reservation: SavedReservation } | Failure;

export async function findReservation(reference: string, email: string): Promise<ManageResult> {
  const result = await callDatabase<SavedReservation | null>("find_reservation", {
    p_reference: String(reference).slice(0, 20),
    p_email: String(email).slice(0, 254),
  });
  if (!result.ok) return result;
  return result.data ? { ok: true, reservation: result.data } : failure("NOT_FOUND");
}

export async function cancelReservation(reference: string, email: string): Promise<ManageResult> {
  const result = await callDatabase<SavedReservation>("cancel_reservation", {
    p_reference: String(reference).slice(0, 20),
    p_email: String(email).slice(0, 254),
  });
  return result.ok ? { ok: true, reservation: result.data } : result;
}

export async function moveReservation(reference: string, email: string, date: string, time: string): Promise<ManageResult> {
  if (!validSlot(String(date), String(time))) return failure("INVALID_TIME");
  const result = await callDatabase<SavedReservation>("move_reservation", {
    p_reference: String(reference).slice(0, 20),
    p_email: String(email).slice(0, 254),
    p_date: date,
    p_time: time,
  });
  return result.ok ? { ok: true, reservation: result.data } : result;
}
