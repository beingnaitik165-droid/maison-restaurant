import { saveReservation } from "@/app/staff/actions";
import { AREAS, type AreaId } from "@/lib/reservations/layout";
import type { Booking } from "@/lib/staff/types";
import { ActionForm, Field } from "./forms";

type Props = { tables: { id: string; seats: number; area: string }[]; date: string; today: string; booking?: Booking };

/** For bookings by phone or at the door, and for changes. The database refuses a table that is already taken. */
export function BookingForm({ tables, date, today, booking }: Props) {
  return (
    <ActionForm action={saveReservation} hidden={booking ? { id: booking.id } : {}} submit={booking ? "Save changes" : "Save reservation"} className="grid gap-6 pb-2 pt-5" reset={!booking}>
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <Field label="Date"><input name="date" type="date" min={today} defaultValue={date} required className="staff-input" /></Field>
        <Field label="Time"><input name="time" type="time" defaultValue={booking?.time ?? "19:30"} required className="staff-input" /></Field>
        <Field label="Guests"><input name="guests" type="number" min={1} max={20} defaultValue={booking?.guests ?? 2} required className="staff-input" /></Field>
        <Field label="Table">
          <select name="table" defaultValue={booking?.tableId} required className="staff-input">
            {tables.map((table) => (
              <option key={table.id} value={table.id}>{table.id}: {AREAS[table.area as AreaId]?.name}, up to {table.seats}</option>
            ))}
          </select>
        </Field>
        <Field label="Name"><input name="name" minLength={2} maxLength={80} defaultValue={booking?.name} required className="staff-input" /></Field>
        <Field label="Phone"><input name="phone" type="tel" maxLength={20} defaultValue={booking?.phone ?? ""} className="staff-input" /></Field>
        <Field label="Email (optional)"><input name="email" type="email" maxLength={254} defaultValue={booking?.email ?? ""} className="staff-input" /></Field>
        <Field label="Special requests"><input name="requests" maxLength={500} defaultValue={booking?.requests} className="staff-input" /></Field>
      </div>
    </ActionForm>
  );
}
