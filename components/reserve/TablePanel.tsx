"use client";

import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { PhotoFrame } from "@/components/site/PhotoFrame";
import { formatDate } from "@/lib/reservations/config";
import { AREAS, VIEW_LABELS, type DiningTable } from "@/lib/reservations/layout";
import type { Evening } from "./EveningFields";
import type { DisplayStatus } from "./PlanTable";

type TablePanelProps = {
  table: DiningTable;
  status: DisplayStatus;
  evening: Evening;
  onReserve: () => void;
  onClose: () => void;
};

/** What a guest needs to know about one table. A side panel on desktop, a bottom sheet on phones. */
export function TablePanel({ table, status, evening, onReserve, onClose }: TablePanelProps) {
  const area = AREAS[table.area];
  const [view, setView] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);

  // Announce the choice and let keyboard users continue from here.
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, []);

  const fits = evening.guests <= table.seats && evening.guests >= table.minGuests;
  const party = `${evening.guests} ${evening.guests === 1 ? "guest" : "guests"}`;
  const note =
    status === "available"
      ? `Free on ${formatDate(evening.date, "short")} at ${evening.time}, for two hours.`
      : status === "reserved"
        ? `Already reserved around ${evening.time} on ${formatDate(evening.date, "short")}. Try another time or table.`
        : status === "unavailable"
          ? "Out of service at the moment."
          : status === "unknown"
            ? "Live availability isn't showing right now, so this table can't be reserved yet."
            : evening.guests > table.seats
              ? `Seats up to ${table.seats}, and you are ${party}.`
              : evening.guests < table.minGuests
                ? `Kept for parties of ${table.minGuests} or more.`
                : "Outside the area you're looking at.";

  return (
    <aside
      aria-labelledby="table-panel-title"
      className="table-panel"
      data-lenis-prevent
      onKeyDown={(event) => event.key === "Escape" && onClose()}
    >
      <div className="relative h-32 shrink-0 overflow-hidden sm:h-52 lg:h-[33%]">
        {area.views.map((photo, index) => (
          <div key={photo.src} className="panel-view absolute inset-0" data-shown={index === view} aria-hidden={index !== view}>
            <PhotoFrame photo={photo} sizes="(min-width: 1024px) 420px, 100vw" className="h-full w-full" />
          </div>
        ))}
        <div className="title-shade pointer-events-none absolute inset-x-0 bottom-0 h-1/2" />
        <div role="group" aria-label="Photographs of this area" className="absolute inset-x-6 bottom-1 flex gap-5 lg:bottom-3">
          {VIEW_LABELS.map((label, index) => (
            <button key={label} type="button" aria-pressed={index === view} onClick={() => setView(index)} className="view-tab">
              {label}
            </button>
          ))}
        </div>
        <button type="button" onClick={onClose} aria-label="Close table details" className="plan-control absolute right-4 top-4">
          <X size={18} strokeWidth={1.5} />
        </button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-6 pb-4 pt-5 lg:px-8">
        <p className="eyebrow">{area.name}</p>
        <h3 id="table-panel-title" ref={heading} tabIndex={-1} className="mt-2 font-display text-4xl lg:text-5xl font-light leading-none outline-none">
          Table {table.id.slice(1)}
        </h3>
        <dl className="mt-4 grid grid-cols-3 gap-4 border-y border-ivory-100/15 py-3 text-body">
          <div>
            <dt className="text-ivory-100/60">Seats</dt>
            <dd className="mt-1">{table.minGuests > 1 ? `${table.minGuests} to ${table.seats}` : `Up to ${table.seats}`}</dd>
          </div>
          <div>
            <dt className="text-ivory-100/60">Privacy</dt>
            <dd className="mt-1">{area.privacy}</dd>
          </div>
          <div>
            <dt className="text-ivory-100/60">Window view</dt>
            <dd className="mt-1">{table.windowView ? "Yes" : "No"}</dd>
          </div>
        </dl>

        <p className="mt-4 text-body text-ivory-100/80">{area.description}</p>

      </div>

      {/* Always in view, however short the screen. */}
      <div className="shrink-0 border-t border-ivory-100/15 px-6 pb-5 pt-4 lg:px-8 lg:pb-7">
        <p className="flex gap-3 text-body" role="status">
          <span aria-hidden="true" className="status-dot mt-[0.45em]" data-status={status} />
          <span>{note}</span>
        </p>

        <button type="button" className="btn-maison mt-4 w-full" disabled={status !== "available" || !fits} onClick={onReserve}>
          Reserve this table
        </button>
      </div>
    </aside>
  );
}
