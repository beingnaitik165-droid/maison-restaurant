import Link from "next/link";
import { ActionButton, ActionForm } from "@/components/staff/forms";
import { PageHead, Problem } from "@/components/staff/StaffShell";
import { formatDate, isRealDate, restaurantDate } from "@/lib/reservations/config";
import { addDays, clock, hours } from "@/lib/staff/format";
import { can, ROLES } from "@/lib/staff/roles";
import type { Member } from "@/lib/staff/types";
import { allowed, asStaff } from "@/lib/server/staff";
import { assignShift, clockInOrOut, correctAttendance } from "../actions";

type Roster = {
  shifts: { id: string; name: string; starts: string; ends: string }[];
  assignments: { staffId: string; date: string; shift: string }[];
  attendance: { id: string; staffId: string; name: string; date: string; in: string; out: string | null; corrected: boolean; minutes: number }[];
};

const mondayOf = (date: string) => addDays(date, -((new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7));

export default async function ShiftsPage({ searchParams }: PageProps<"/staff/shifts">) {
  const query = await searchParams;
  const me = await allowed();
  if (!me) return null;
  const today = restaurantDate();
  const week = mondayOf(typeof query.date === "string" && isRealDate(query.date) ? query.date : today);
  const [roster, team] = await Promise.all([asStaff<Roster>("roster", { p_from: week, p_to: addDays(week, 6) }), asStaff<Member[]>("team")]);
  if (!roster.ok) return <Problem message={roster.message} />;
  if (!team.ok) return <Problem message={team.message} />;

  const manager = can(me.role, "manage");
  const people = team.data.filter((person) => person.active);
  const days = Array.from({ length: 7 }, (_, index) => addDays(week, index));
  const { shifts, assignments, attendance } = roster.data;
  const has = (staffId: string, date: string, shift: string) => assignments.some((item) => item.staffId === staffId && item.date === date && item.shift === shift);
  const open = attendance.find((item) => item.staffId === me.id && !item.out);

  return (
    <>
      <PageHead title="Shifts" note={`${formatDate(week, "short")} to ${formatDate(addDays(week, 6), "short")}`}>
        <Link className="area-chip" href={`/staff/shifts?date=${addDays(week, -7)}`}>Previous week</Link>
        {week !== mondayOf(today) && <Link className="area-chip" href="/staff/shifts">This week</Link>}
        <Link className="area-chip" href={`/staff/shifts?date=${addDays(week, 7)}`}>Next week</Link>
        {week === mondayOf(today) && <ActionButton action={clockInOrOut} hidden={{ value: open ? "out" : "in" }} label={open ? "Clock out" : "Clock in"} primary={!open} />}
      </PageHead>

      <p className="mb-6 text-body text-ivory-100/75">
        {shifts.map((shift) => `${shift.name} ${shift.starts} to ${shift.ends}`).join(", ")}.
        {manager && " Press a letter to plan or remove a shift."}
      </p>

      <div className="-mx-5 overflow-x-auto px-5 lg:mx-0 lg:px-0">
        <table data-roster className="staff-table min-w-[56rem]">
          <thead>
            <tr>
              <th scope="col">{manager ? "Team" : "You"}</th>
              {days.map((day) => <th key={day} scope="col" className={day === today ? "!text-gold-300" : ""}>{formatDate(day, "short")}</th>)}
            </tr>
          </thead>
          <tbody>
            {people.map((person) => (
              <tr key={person.id}>
                <th scope="row" className="!text-base !text-ivory-100">{person.name}<span className="block text-sm text-ivory-100/60">{ROLES[person.role]}</span></th>
                {days.map((day) => (
                  <td key={day}>
                    <div className="flex gap-1">
                      {shifts.map((shift) => {
                        const on = has(person.id, day, shift.id);
                        if (!manager) return on && <span key={shift.id} className="block">{shift.name}</span>;
                        return (
                          <ActionButton key={shift.id} action={assignShift} pressed={on} hidden={{ staff: person.id, date: day, shift: shift.id, value: on ? "off" : "on" }}
                            label={shift.name[0]} name={`${shift.name}, ${person.name}, ${formatDate(day, "short")}`} />
                        );
                      })}
                    </div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section className="mt-14">
        <h2 className="staff-heading">Hours worked</h2>
        {attendance.length === 0 ? (
          <p className="text-body text-ivory-100/70">Nobody clocked in this week.</p>
        ) : (
          <ul className="staff-list">
            {attendance.map((item) => (
              <li key={item.id} className="grid gap-x-6 gap-y-1 sm:grid-cols-[1fr_1fr_8rem]">
                <span className="font-medium">{item.name}</span>
                <span>{formatDate(item.date, "short")}, {clock(item.in)} to {item.out ? clock(item.out) : "now"}{item.corrected && <span className="text-ivory-100/60"> · corrected</span>}</span>
                <span className="sm:text-right">{hours(item.minutes)}</span>
                {manager && (
                  <details className="staff-details text-sm sm:col-span-3">
                    <summary className="text-ivory-100/70">Correct finishing time</summary>
                    <ActionForm action={correctAttendance} hidden={{ id: item.id }} submit="Save time" primary={false} className="flex flex-wrap items-center gap-3 pb-2">
                      <input name="out" type="datetime-local" required defaultValue={`${item.date}T23:00`} aria-label={`When ${item.name} finished`} className="staff-input max-w-64" />
                    </ActionForm>
                  </details>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
