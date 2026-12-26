"use client";

import { Minus, Plus } from "lucide-react";
import { BOOKING_WINDOW_DAYS, MAX_GUESTS, restaurantDate, restaurantTime, SLOTS } from "@/lib/reservations/config";

export type Evening = { date: string; time: string; guests: number };

/** Times that can still be booked on a given day. */
export const openSlots = (date: string) => {
  const today = restaurantDate();
  if (date < today) return [];
  const now = restaurantTime();
  return SLOTS.filter((slot) => date > today || slot > now);
};

/** Date, time and party size. Used above the plan. */
export function EveningFields({ evening, onChange }: { evening: Evening; onChange: (evening: Evening) => void }) {
  const slots = openSlots(evening.date);

  const setDate = (date: string) => {
    if (!date) return;
    const next = openSlots(date);
    onChange({ ...evening, date, time: next.some((slot) => slot === evening.time) ? evening.time : (next[0] ?? evening.time) });
  };
  const setGuests = (guests: number) => onChange({ ...evening, guests: Math.min(Math.max(guests, 1), MAX_GUESTS) });

  return (
    <div className="grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-[1.2fr_1fr_1fr] lg:gap-x-10">
      <label className="col-span-2 flex flex-col gap-2 lg:col-span-1">
        <span className="eyebrow">Date</span>
        <input
          type="date"
          value={evening.date}
          min={restaurantDate()}
          max={restaurantDate(BOOKING_WINDOW_DAYS)}
          onChange={(event) => setDate(event.target.value)}
          className="field-input"
          style={{ colorScheme: "dark" }}
        />
      </label>
      <label className="flex flex-col gap-2">
        <span className="eyebrow">Time</span>
        <select value={evening.time} onChange={(event) => onChange({ ...evening, time: event.target.value })} className="field-input" disabled={slots.length === 0}>
          {slots.length === 0 && <option>Fully past</option>}
          {slots.map((slot) => (
            <option key={slot} value={slot} className="bg-ink-900">
              {slot}
            </option>
          ))}
        </select>
      </label>
      <div role="group" aria-label="Number of guests" className="flex flex-col gap-2">
        <span className="eyebrow">Guests</span>
        <div className="flex h-[3.3rem] items-center justify-between border-b border-gold-300/45">
          <button type="button" className="step-button" aria-label="One guest fewer" disabled={evening.guests <= 1} onClick={() => setGuests(evening.guests - 1)}>
            <Minus size={16} strokeWidth={1.5} />
          </button>
          <output className="text-body-lg tabular-nums" aria-live="polite">
            {evening.guests}
          </output>
          <button type="button" className="step-button" aria-label="One guest more" disabled={evening.guests >= MAX_GUESTS} onClick={() => setGuests(evening.guests + 1)}>
            <Plus size={16} strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </div>
  );
}
