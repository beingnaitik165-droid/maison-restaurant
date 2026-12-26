"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import { isRealDate, MAX_GUESTS, restaurantDate, SLOTS } from "@/lib/reservations/config";
import { AREAS, fitsParty, tableById, TABLES, type AreaId, type DiningTable } from "@/lib/reservations/layout";
import { EveningFields, openSlots, type Evening } from "./EveningFields";
import { FloorPlan } from "./FloorPlan";
import type { DisplayStatus } from "./PlanTable";
import { ReservationDialog } from "./ReservationDialog";
import { TablePanel } from "./TablePanel";
import { useAvailability } from "./useAvailability";

const never = () => () => {};

/** Dates depend on "now", so the interactive part starts in the browser. */
export function ReserveExperience() {
  const inBrowser = useSyncExternalStore(never, () => true, () => false);
  return inBrowser ? <Experience /> : <div className="min-h-[100svh]" aria-hidden="true" />;
}

/** The evening chosen on the home page, or a sensible first suggestion. */
function firstEvening(): Evening {
  const query = new URLSearchParams(window.location.search);
  const asked = query.get("date") ?? "";
  const date = isRealDate(asked) && openSlots(asked).length > 0 ? asked : openSlots(restaurantDate()).length > 0 ? restaurantDate() : restaurantDate(1);
  const slots = openSlots(date);
  const askedTime = SLOTS.find((slot) => slot === query.get("time"));
  const guests = Number(query.get("guests"));
  return {
    date,
    time: slots.find((slot) => slot === (askedTime ?? "19:30")) ?? slots[0],
    guests: Number.isInteger(guests) && guests >= 1 && guests <= MAX_GUESTS ? guests : 2,
  };
}

const LEGEND: [DisplayStatus | "selected", string][] = [
  ["available", "Available"],
  ["reserved", "Reserved"],
  ["selected", "Selected"],
  ["unavailable", "Unavailable"],
];

function Experience() {
  const [evening, setEvening] = useState(firstEvening);
  const [area, setArea] = useState<AreaId | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [booking, setBooking] = useState(false);
  const { tables, seats, state, refresh } = useAvailability(evening.date, evening.time);

  // A manager can change how many people a table takes.
  const seated = useCallback(
    (table: DiningTable): DiningTable => {
      const limits = seats?.[table.id];
      return limits ? { ...table, minGuests: limits[0], seats: limits[1] } : table;
    },
    [seats],
  );

  const statusOf = useCallback(
    (table: DiningTable): DisplayStatus => {
      if (!fitsParty(seated(table), evening.guests) || (area && table.area !== area)) return "unsuitable";
      return tables?.[table.id] ?? "unknown";
    },
    [tables, seated, evening.guests, area],
  );

  const chosen = tableById(selectedId);
  const selected = chosen && seated(chosen);
  const free = TABLES.filter((table) => statusOf(table) === "available").length;
  const chooseArea = (next: AreaId | null) => {
    setArea(next);
    if (next && selected?.area !== next) setSelectedId(null);
  };

  const summary =
    state === "ready"
      ? free > 0
        ? `${free} ${free === 1 ? "table suits" : "tables suit"} you at ${evening.time}`
        : "No table suits this choice. Try another time, area or party size."
      : state === "loading"
        ? "Checking the reservation book…"
        : state === "not_connected"
          ? "Online reservations aren't open yet. You can still explore the room."
          : "We can't reach the reservation book right now. We'll keep trying.";

  return (
    <div>
      <div className="mx-auto max-w-[var(--container-maison)] px-[var(--spacing-gutter)]">
        <EveningFields evening={evening} onChange={setEvening} />

        <div className="mt-8 flex flex-col gap-6 lg:mt-10 lg:flex-row lg:items-center lg:justify-between">
          <div role="group" aria-label="Seating area" className="-mx-[var(--spacing-gutter)] flex gap-2 overflow-x-auto px-[var(--spacing-gutter)] pb-1 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:px-0">
            <button type="button" className="area-chip" aria-pressed={area === null} onClick={() => chooseArea(null)}>
              Anywhere
            </button>
            {(Object.keys(AREAS) as AreaId[]).map((id) => (
              <button key={id} type="button" className="area-chip" aria-pressed={area === id} onClick={() => chooseArea(area === id ? null : id)}>
                {AREAS[id].name}
              </button>
            ))}
          </div>
          <p role="status" className="shrink-0 text-body text-ivory-100/80">
            {summary}
          </p>
        </div>
      </div>

      <div className="relative mt-8 border-y border-ivory-100/10 lg:mt-10">
        <FloorPlan statusOf={statusOf} selectedId={selectedId} onSelect={(id) => setSelectedId((current) => (current === id ? null : id))} />
        {selected && (
          <TablePanel key={selected.id} table={selected} status={statusOf(selected)} evening={evening} onReserve={() => setBooking(true)} onClose={() => setSelectedId(null)} />
        )}
      </div>

      <div className="mx-auto flex max-w-[var(--container-maison)] flex-wrap items-center justify-between gap-x-10 gap-y-4 px-[var(--spacing-gutter)] py-6 text-body text-ivory-100/80">
        <ul className="flex flex-wrap gap-x-7 gap-y-3">
          {LEGEND.map(([status, label]) => (
            <li key={status} className="flex items-center gap-3">
              <span aria-hidden="true" className="status-dot" data-status={status} />
              {label}
            </li>
          ))}
        </ul>
        <p className="text-ivory-100/60">
          <span className="lg:hidden">Swipe to look around, pinch to zoom, tap a table.</span>
          <span className="max-lg:hidden">Choose a table to see it. Drag to move, use + and − to zoom.</span>
        </p>
      </div>

      {booking && selected && (
        <ReservationDialog
          table={selected}
          evening={evening}
          onClose={({ changed, confirmed }) => {
            setBooking(false);
            if (confirmed) setSelectedId(null);
            if (changed) refresh();
          }}
        />
      )}
    </div>
  );
}
