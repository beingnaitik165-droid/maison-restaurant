"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { useCallback, useState } from "react";
import { checkIn, releaseTable, seatReservation, seatWalkIn, setTableState } from "@/app/staff/actions";
import { FloorPlan } from "@/components/reserve/FloorPlan";
import { AREAS, type AreaId, type DiningTable } from "@/lib/reservations/layout";
import { clock, plural, rupees } from "@/lib/staff/format";
import { can, type Role } from "@/lib/staff/roles";
import { FLOOR_STATUS, type FloorStatus, type FloorTable } from "@/lib/staff/types";
import { ActionButton, ActionForm, Field } from "./forms";

/** The restaurant plan guests see, with what is really happening at each table. */
export function StaffFloor({ tables, role }: { tables: FloorTable[]; role: Role }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [only, setOnly] = useState<FloorStatus | null>(null);
  const statusOf = useCallback((table: DiningTable) => tables.find((item) => item.id === table.id)?.status ?? "out_of_service", [tables]);
  const selected = tables.find((table) => table.id === selectedId);

  return (
    <>
      <div className="relative -mx-5 border-y border-ivory-100/10 lg:-mx-10">
        <FloorPlan statusOf={statusOf} statusText={FLOOR_STATUS} selectedId={selectedId} onSelect={(id) => setSelectedId((current) => (current === id ? null : id))} />
        {selected && <TableSheet key={selected.id} table={selected} role={role} onClose={() => setSelectedId(null)} />}
      </div>

      <div role="group" aria-label="Show tables that are" className="mt-6 flex flex-wrap gap-2">
        {(Object.keys(FLOOR_STATUS) as FloorStatus[]).map((status) => (
          <button key={status} type="button" className="area-chip gap-2.5" aria-pressed={only === status} onClick={() => setOnly(only === status ? null : status)}>
            <span aria-hidden="true" className="status-dot" data-status={status} />
            {FLOOR_STATUS[status]} {tables.filter((table) => table.status === status).length}
          </button>
        ))}
      </div>

      <ul className="staff-list mt-8">
        {tables.filter((table) => (only ? table.status === only : table.status !== "available")).map((table) => (
          <li key={table.id}>
            <button type="button" onClick={() => setSelectedId(table.id)} className="grid w-full grid-cols-[3rem_1fr_auto] items-center gap-4 text-left hover:text-gold-300">
              <span className="font-medium">{table.id}</span>
              <span>
                {FLOOR_STATUS[table.status]}
                <span className="text-ivory-100/65">
                  {table.orderId ? ` · ${plural(table.guests!, "guest")} since ${clock(table.since)}` : table.next ? ` · ${table.next.time}, ${plural(table.next.guests, "guest")}` : ""}
                </span>
                {table.ready > 0 && <strong className="font-medium text-[var(--status-available)]"> · food ready</strong>}
              </span>
              <span className="text-ivory-100/70">{table.total ? rupees(table.total) : ""}</span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

function TableSheet({ table, role, onClose }: { table: FloorTable; role: Role; onClose: () => void }) {
  const { next } = table;
  const free = table.status === "available" || table.status === "reserved" || table.status === "arrived";
  const seated = Boolean(table.orderId);
  const seat = can(role, "seat");
  return (
    <aside aria-labelledby="sheet-title" className="table-panel" onKeyDown={(event) => event.key === "Escape" && onClose()}>
      <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto overscroll-contain px-6 py-6 lg:px-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="flex items-center gap-3 text-body">
              <span aria-hidden="true" className="status-dot" data-status={table.status} />
              {FLOOR_STATUS[table.status]}
            </p>
            <h2 id="sheet-title" className="mt-2 font-display text-4xl font-light">Table {table.id.slice(1)}</h2>
            <p className="mt-1 text-sm text-ivory-100/70">{AREAS[table.area as AreaId]?.name}, up to {table.seats}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close table details" className="plan-control">
            <X size={18} strokeWidth={1.5} />
          </button>
        </div>

        {seated && (
          <section className="grid gap-4 border-t border-ivory-100/15 pt-5">
            <p className="text-body-lg">
              {table.guestName && `${table.guestName}, `}{plural(table.guests!, "guest")}
              <span className="block text-body text-ivory-100/70">Order {table.orderNumber} · {rupees(table.total ?? 0)} before tax</span>
            </p>
            {table.requests && <p className="border-l border-gold-300/60 pl-4 text-body">{table.requests}</p>}
            {table.ready > 0 && <p className="text-body text-[var(--status-available)]">Food is ready to serve.</p>}
            <div className="flex flex-wrap items-start gap-2">
              {can(role, "seeOrders") && <Link href={`/staff/orders/${table.orderId}`} className="staff-button">{can(role, "order") && table.orderStatus === "open" ? "Add or view order" : "View order"}</Link>}
              {can(role, "bill") && table.orderStatus === "open" && <Link href={`/staff/bills/new?order=${table.orderId}`} className="area-chip">Make the bill</Link>}
              {can(role, "bill") && table.orderStatus === "billed" && <Link href="/staff/bills" className="area-chip">Take payment</Link>}
              {role !== "kitchen" && (table.status === "occupied" || table.status === "food_preparing") && Boolean(table.total) && (
                <ActionButton action={setTableState} hidden={{ id: table.id, value: "bill_requested" }} label="Guests asked for the bill" />
              )}
              {seat && !table.total && <ActionButton action={releaseTable} hidden={{ id: table.id }} label="Guests left" confirm={`Close table ${table.id} without an order?`} />}
            </div>
          </section>
        )}

        {table.status === "cleaning" && role !== "kitchen" && <ActionButton action={setTableState} hidden={{ id: table.id, value: "free" }} label="Table is clean and ready" primary />}

        {next && (
          <section className="grid gap-4 border-t border-ivory-100/15 pt-5">
            <p className="text-body-lg">
              {next.time}, {plural(next.guests, "guest")}
              <span className="block text-body text-ivory-100/70">{next.name ?? "Reserved"}{next.arrived && " · has arrived"}</span>
            </p>
            {next.requests && <p className="border-l border-gold-300/60 pl-4 text-body">{next.requests}</p>}
            {seat && (
              <div className="flex flex-wrap items-start gap-2">
                {free && <ActionButton action={seatReservation} hidden={{ id: next.id }} label="Seat them now" primary />}
                {!next.arrived && can(role, "seeGuests") && <ActionButton action={checkIn} hidden={{ id: next.id }} label="They have arrived" />}
              </div>
            )}
          </section>
        )}

        {seat && (table.status === "available" || table.status === "reserved") && (
          <section className="border-t border-ivory-100/15 pt-5">
            <h3 className="mb-4 font-ui text-body font-medium">Guests without a reservation</h3>
            <ActionForm action={seatWalkIn} hidden={{ id: table.id }} submit="Seat walk-in" busy="Seating…" primary={!next}>
              <div className="grid grid-cols-[6rem_1fr] gap-4">
                <Field label="Guests"><input name="guests" type="number" min={1} max={table.seats} defaultValue={Math.min(2, table.seats)} required className="staff-input" /></Field>
                <Field label="Name (optional)"><input name="name" maxLength={80} className="staff-input" /></Field>
              </div>
            </ActionForm>
          </section>
        )}
      </div>
    </aside>
  );
}
