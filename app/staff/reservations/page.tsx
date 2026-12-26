import { BookingForm } from "@/components/staff/BookingForm";
import { ActionButton } from "@/components/staff/forms";
import { DayPicker, NotForYou, PageHead, Problem } from "@/components/staff/StaffShell";
import { formatDate, isRealDate, restaurantDate } from "@/lib/reservations/config";
import { addDays, plural } from "@/lib/staff/format";
import type { Booking, FloorTable } from "@/lib/staff/types";
import { allowed, asStaff } from "@/lib/server/staff";
import { checkIn, seatReservation, setReservationStatus } from "../actions";

const STATUS: Record<Booking["status"], string> = { confirmed: "Confirmed", seated: "Seated", completed: "Finished", no_show: "Did not come", cancelled: "Cancelled" };

export default async function ReservationsPage({ searchParams }: PageProps<"/staff/reservations">) {
  const query = await searchParams;
  const me = await allowed("seeGuests");
  if (!me) return <NotForYou />;
  const today = restaurantDate();
  const date = typeof query.date === "string" && isRealDate(query.date) ? query.date : today;
  const [book, floor] = await Promise.all([asStaff<Booking[]>("reservation_book", { p_date: date }), asStaff<FloorTable[]>("floor_state")]);
  if (!book.ok) return <Problem message={book.message} />;
  if (!floor.ok) return <Problem message={floor.message} />;

  const live = book.data.filter((item) => item.status !== "cancelled" && item.status !== "no_show");
  const tables = floor.data.filter((table) => table.status !== "out_of_service").map(({ id, seats, area }) => ({ id, seats, area }));

  return (
    <>
      <PageHead title="Reservations" note={`${formatDate(date)}: ${plural(live.length, "party", "parties")}, ${plural(live.reduce((sum, item) => sum + item.guests, 0), "guest")}`}>
        <DayPicker base="/staff/reservations" date={date} today={today} previous={addDays(date, -1)} next={addDays(date, 1)} />
      </PageHead>

      <details className="staff-details mb-10">
        <summary>New reservation</summary>
        <BookingForm tables={tables} date={date < today ? today : date} today={today} />
      </details>

      {book.data.length === 0 ? (
        <p className="text-body-lg text-ivory-100/80">No reservations for this day.</p>
      ) : (
        <ul className="staff-list">
          {book.data.map((item) => {
            const off = item.status === "cancelled" || item.status === "no_show";
            return (
              <li key={item.id} className="grid gap-x-8 gap-y-3 !py-5 lg:grid-cols-[4.5rem_1fr_1.2fr_auto]">
                <p className="font-display text-2xl leading-tight">{item.time}</p>
                <div>
                  <p className={off ? "line-through opacity-65" : "font-medium"}>{item.name}, {plural(item.guests, "guest")}</p>
                  <p className="text-ivory-100/70">
                    {item.tableId} · {item.status === "confirmed" && item.arrived ? "Arrived" : STATUS[item.status]}
                    {item.source !== "online" && ` · ${item.source === "walk_in" ? "walk-in" : "booked by staff"}`}
                  </p>
                </div>
                <div className="break-words text-ivory-100/80">
                  <p>{[item.phone, item.email].filter(Boolean).join(" · ") || "No contact details"}</p>
                  <p className="text-sm text-ivory-100/60">{item.reference}</p>
                  {item.requests && <p className="mt-2 border-l border-gold-300/60 pl-3 text-ivory-100">{item.requests}</p>}
                </div>
                <div className="flex flex-wrap items-start gap-2 lg:max-w-72 lg:justify-end">
                  {item.status === "confirmed" && date === today && (
                    <>
                      <ActionButton action={seatReservation} hidden={{ id: item.id }} label="Seat" name={`Seat ${item.name}`} primary />
                      {!item.arrived && <ActionButton action={checkIn} hidden={{ id: item.id }} label="Arrived" name={`${item.name} has arrived`} />}
                      {!item.arrived && <ActionButton action={setReservationStatus} hidden={{ id: item.id, value: "no_show" }} label="Didn't come" name={`${item.name} did not come`} confirm={`Mark ${item.name} as not coming? The table becomes free.`} />}
                    </>
                  )}
                  {item.status === "confirmed" && <ActionButton action={setReservationStatus} hidden={{ id: item.id, value: "cancelled" }} label="Cancel" name={`Cancel ${item.name}`} confirm={`Cancel the reservation for ${item.name}? The table becomes free.`} />}
                  {off && <ActionButton action={setReservationStatus} hidden={{ id: item.id, value: "confirmed" }} label="Restore" name={`Restore ${item.name}`} />}
                </div>
                {item.status === "confirmed" && !item.arrived && (
                  <details className="staff-details lg:col-span-4">
                    <summary>Change details</summary>
                    <BookingForm tables={tables} date={item.date} today={today} booking={item} />
                  </details>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
