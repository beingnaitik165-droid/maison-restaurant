"use client";

import { useState, useTransition, type FormEvent } from "react";
import { cancelReservation, findReservation, moveReservation } from "@/app/reserve/actions";
import { BOOKING_WINDOW_DAYS, formatDate, restaurantDate } from "@/lib/reservations/config";
import { AREAS, tableById } from "@/lib/reservations/layout";
import { messageFor } from "@/lib/reservations/messages";
import type { Failure, SavedReservation } from "@/lib/reservations/types";
import { openSlots } from "./EveningFields";

type Outcome = { ok: true; reservation: SavedReservation } | Failure;

/** Find a reservation with its reference and email, then move or cancel it. */
export function ManageReservation() {
  const [found, setFound] = useState<SavedReservation | null>(null);
  const [notice, setNotice] = useState<{ good: boolean; text: string } | null>(null);
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [slot, setSlot] = useState({ date: "", time: "" });
  const [busy, start] = useTransition();

  const run = (action: () => Promise<Outcome>, success?: string) =>
    start(async () => {
      setNotice(null);
      let outcome: Outcome;
      try {
        outcome = await action();
      } catch {
        outcome = { ok: false, code: "UNREACHABLE", message: messageFor("UNREACHABLE") };
      }
      if (outcome.ok) {
        setFound(outcome.reservation);
        setSlot({ date: outcome.reservation.date, time: outcome.reservation.time });
        setConfirmingCancel(false);
        if (success) setNotice({ good: true, text: success });
      } else setNotice({ good: false, text: outcome.message });
    });

  function find(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    run(() => findReservation(String(form.get("reference")), String(form.get("email"))));
  }

  const message = (
    <div aria-live="polite" className="min-h-[1.6em]">
      {notice && <p className={`status-in text-body ${notice.good ? "text-gold-300" : "text-[#f0b5ad]"}`}>{notice.text}</p>}
    </div>
  );

  if (!found) {
    return (
      <form onSubmit={find} className="grid max-w-xl gap-10">
        <label className="flex flex-col gap-2">
          <span className="eyebrow">Reference</span>
          <input name="reference" required maxLength={20} placeholder="MSN-" autoComplete="off" autoCapitalize="characters" className="field-input" />
        </label>
        <label className="flex flex-col gap-2">
          <span className="eyebrow">Email used for the booking</span>
          <input name="email" type="email" required autoComplete="email" className="field-input" />
        </label>
        <button type="submit" className="btn-maison justify-self-start" disabled={busy}>
          {busy ? "Looking…" : "Find my reservation"}
        </button>
        {message}
      </form>
    );
  }

  const table = tableById(found.tableId);
  const canChange = found.status === "confirmed" && found.upcoming;
  const slots = slot.date ? openSlots(slot.date) : [];

  return (
    <div className="max-w-2xl">
      <dl className="border-t border-ivory-100/15">
        {[
          ["Reference", found.reference],
          ["Status", found.status === "no_show" ? "Missed" : found.status[0].toUpperCase() + found.status.slice(1)],
          ["Table", `${found.tableId.slice(1)}${table ? `, ${AREAS[table.area].name}` : ""}`],
          ["When", `${formatDate(found.date)}, ${found.time}`],
          ["Guests", String(found.guests)],
        ].map(([label, value]) => (
          <div key={label} className="flex items-baseline justify-between gap-6 border-b border-ivory-100/15 py-4">
            <dt className="eyebrow">{label}</dt>
            <dd className="text-right text-body-lg">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-6">{message}</div>

      {canChange && (
        <>
          <div className="mt-10 grid gap-x-8 gap-y-6 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
            <label className="flex flex-col gap-2">
              <span className="eyebrow">New date</span>
              <input type="date" value={slot.date} min={restaurantDate()} max={restaurantDate(BOOKING_WINDOW_DAYS)} onChange={(event) => setSlot({ ...slot, date: event.target.value })} className="field-input" style={{ colorScheme: "dark" }} />
            </label>
            <label className="flex flex-col gap-2">
              <span className="eyebrow">New time</span>
              <select value={slot.time} onChange={(event) => setSlot({ ...slot, time: event.target.value })} className="field-input">
                {!slots.some((item) => item === slot.time) && <option value={slot.time}>Choose</option>}
                {slots.map((item) => (
                  <option key={item} value={item} className="bg-ink-900">
                    {item}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="btn-maison"
              disabled={busy || !slots.some((item) => item === slot.time) || (slot.date === found.date && slot.time === found.time)}
              onClick={() => run(() => moveReservation(found.reference, found.email, slot.date, slot.time), "Your reservation has been moved. The table stays the same.")}
            >
              Move
            </button>
          </div>

          <div className="mt-14 border-t border-ivory-100/15 pt-8">
            {confirmingCancel ? (
              <div className="flex flex-wrap items-center gap-6">
                <p className="text-body-lg">Cancel this reservation? The table will be offered to others.</p>
                <button type="button" className="btn-maison" disabled={busy} onClick={() => run(() => cancelReservation(found.reference, found.email), "Your reservation has been cancelled.")}>
                  Yes, cancel it
                </button>
                <button type="button" className="py-3 underline decoration-gold-300 underline-offset-4" onClick={() => setConfirmingCancel(false)}>
                  Keep it
                </button>
              </div>
            ) : (
              <button type="button" className="py-3 text-body-lg underline decoration-gold-300 underline-offset-8" onClick={() => setConfirmingCancel(true)}>
                Cancel this reservation
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
