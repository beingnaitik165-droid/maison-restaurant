import Link from "next/link";
import { ActionButton } from "@/components/staff/forms";
import { PageHead, Problem } from "@/components/staff/StaffShell";
import { formatDate } from "@/lib/reservations/config";
import { clock, plural, rupees } from "@/lib/staff/format";
import { can, ROLES, type Role } from "@/lib/staff/roles";
import { FLOOR_STATUS, type FloorStatus, type FloorTable } from "@/lib/staff/types";
import { allowed, asStaff } from "@/lib/server/staff";
import { clockInOrOut } from "./actions";

type Dashboard = {
  date: string;
  clockedInAt: string | null;
  myShifts: { name: string; starts: string; ends: string }[];
  reservations: { count: number; guests: number; toCome: number };
  inHouse: number;
  kitchen: { new: number; cooking: number; ready: number };
  sales: { received: number; refunded: number; paidBills: number; pending: number; pendingAmount: number } | null;
  onDuty: { name: string; role: Role; since: string }[] | null;
};

export default async function TodayPage() {
  const me = await allowed();
  if (!me) return null;
  const [day, floor] = await Promise.all([asStaff<Dashboard>("dashboard"), asStaff<FloorTable[]>("floor_state")]);
  if (!day.ok) return <Problem message={day.message} />;
  if (!floor.ok) return <Problem message={floor.message} />;
  const { reservations, kitchen, sales, onDuty, myShifts, clockedInAt } = day.data;

  const count = (...statuses: FloorStatus[]) => floor.data.filter((table) => statuses.includes(table.status)).length;
  const upcoming = floor.data.filter((table) => table.next).sort((a, b) => a.next!.time.localeCompare(b.next!.time)).slice(0, 8);

  return (
    <>
      <PageHead title={`Hello, ${me.name.split(" ")[0]}`} note={formatDate(day.data.date)}>
        <ActionButton action={clockInOrOut} hidden={{ value: clockedInAt ? "out" : "in" }} label={clockedInAt ? "Clock out" : "Clock in"} primary={!clockedInAt} />
      </PageHead>
      <p className="mb-10 text-body text-ivory-100/80">
        {clockedInAt ? `Clocked in since ${clock(clockedInAt)}.` : "You aren't clocked in."}{" "}
        {myShifts.length > 0 ? `Your shift today: ${myShifts.map((shift) => `${shift.name}, ${shift.starts} to ${shift.ends}`).join(" and ")}.` : "No shift is planned for you today."}
      </p>

      <dl className="staff-figures">
        <Figure label="Reservations today" value={reservations.count} note={`${plural(reservations.guests, "guest")}, ${reservations.toCome} still to come`} href={can(me.role, "seeGuests") ? "/staff/reservations" : undefined} />
        <Figure label="Guests in the house" value={day.data.inHouse} note={plural(count("occupied", "food_preparing", "bill_requested"), "table")} href="/staff/floor" />
        <Figure label="Tables free now" value={count("available")} note={`${count("reserved", "arrived")} reserved or arrived`} href="/staff/floor" />
        <Figure label="In the kitchen" value={kitchen.new + kitchen.cooking} note={`${kitchen.new} waiting, ${kitchen.ready} ready to serve`} href={can(me.role, "seeOrders") ? "/staff/kitchen" : undefined} />
        {sales && <Figure label="Received today" value={rupees(sales.received - sales.refunded)} note={`${plural(sales.paidBills, "paid bill")}${sales.pending ? `, ${sales.pending} unpaid (${rupees(sales.pendingAmount)})` : ""}`} href="/staff/bills" />}
      </dl>

      <div className="mt-14 grid gap-14 xl:grid-cols-2">
        <section>
          <h2 className="staff-heading">Arriving next</h2>
          {upcoming.length === 0 ? (
            <p className="text-body text-ivory-100/70">No more reservations today.</p>
          ) : (
            <ul className="staff-list">
              {upcoming.map((table) => (
                <li key={table.id} className="grid grid-cols-[4.5rem_1fr_auto] items-baseline gap-4">
                  <span className="font-display text-2xl">{table.next!.time}</span>
                  <span>{table.next!.name ?? "Reserved"}, {plural(table.next!.guests, "guest")}{table.next!.arrived && <strong className="font-medium text-[var(--status-available)]"> · arrived</strong>}</span>
                  <span className="text-ivory-100/70">{table.id}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <h2 className="staff-heading">Tables</h2>
          <ul className="staff-list">
            {(Object.keys(FLOOR_STATUS) as FloorStatus[]).filter((status) => count(status) > 0).map((status) => (
              <li key={status} className="grid grid-cols-[1.5rem_1fr_auto] items-center gap-3">
                <span aria-hidden="true" className="status-dot" data-status={status} />
                <span>{FLOOR_STATUS[status]}</span>
                <span className="text-right text-ivory-100/70">{floor.data.filter((table) => table.status === status).map((table) => table.id).join(", ")}</span>
              </li>
            ))}
          </ul>
        </section>

        {onDuty && (
          <section>
            <h2 className="staff-heading">On duty</h2>
            {onDuty.length === 0 ? (
              <p className="text-body text-ivory-100/70">Nobody is clocked in.</p>
            ) : (
              <ul className="staff-list">
                {onDuty.map((person) => (
                  <li key={person.name + person.since} className="flex justify-between gap-4">
                    <span>{person.name} <span className="text-ivory-100/60">{ROLES[person.role]}</span></span>
                    <span className="text-ivory-100/70">since {clock(person.since)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
    </>
  );
}

function Figure({ label, value, note, href }: { label: string; value: string | number; note: string; href?: string }) {
  return (
    <div className="relative">
      <dt className="text-sm text-ivory-100/70">{href ? <Link href={href} className="after:absolute after:inset-0 hover:text-gold-300">{label}</Link> : label}</dt>
      <dd className="staff-figure mt-2">{value}</dd>
      <dd className="mt-3 text-sm text-ivory-100/70">{note}</dd>
    </div>
  );
}
