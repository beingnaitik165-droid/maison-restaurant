import Link from "next/link";
import { DayPicker, NotForYou, PageHead, Problem } from "@/components/staff/StaffShell";
import { formatDate, isRealDate, restaurantDate } from "@/lib/reservations/config";
import { addDays, clock, plural, rupees } from "@/lib/staff/format";
import { BILL_STATUS, type BillStatus } from "@/lib/staff/types";
import { allowed, asStaff } from "@/lib/server/staff";

type Book = {
  waiting: { orderId: string; number: number; tableId: string; guests: number; requested: boolean; cooking: boolean; total: number }[];
  bills: { id: string; number: string; tableId: string; total: number; status: BillStatus; createdAt: string; paid: number }[];
};

export default async function BillsPage({ searchParams }: PageProps<"/staff/bills">) {
  const query = await searchParams;
  if (!(await allowed("bill"))) return <NotForYou />;
  const today = restaurantDate();
  const date = typeof query.date === "string" && isRealDate(query.date) && query.date <= today ? query.date : today;
  const book = await asStaff<Book>("bill_book", { p_date: date });
  if (!book.ok) return <Problem message={book.message} />;
  const waiting = book.data.waiting.filter((order) => order.total > 0);

  return (
    <>
      <PageHead title="Bills" note={formatDate(date)}>
        <DayPicker base="/staff/bills" date={date} today={today} previous={addDays(date, -1)} next={addDays(date, 1)} />
      </PageHead>
      {date === today && (
        <section className="mb-12">
          <h2 className="staff-heading">Tables without a bill</h2>
          {waiting.length === 0 ? (
            <p className="text-body text-ivory-100/70">None.</p>
          ) : (
            <ul className="staff-list">
              {waiting.map((order) => (
                <li key={order.orderId} className="grid grid-cols-[3rem_1fr_auto] items-center gap-4">
                  <span className="font-medium">{order.tableId}</span>
                  <span>
                    {rupees(order.total)}, {plural(order.guests, "guest")}
                    <span className="block text-sm text-ivory-100/70">{order.requested ? "Asked for the bill" : order.cooking ? "Some dishes not served yet" : `Order ${order.number}`}</span>
                  </span>
                  <Link href={`/staff/bills/new?order=${order.orderId}`} className={order.requested ? "staff-button" : "area-chip"}>Make the bill</Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
      <section>
        <h2 className="staff-heading">Bills</h2>
        {book.data.bills.length === 0 ? (
          <p className="text-body text-ivory-100/70">No bills for this day.</p>
        ) : (
          <ul className="staff-list">
            {book.data.bills.map((bill) => (
              <li key={bill.id}>
                <Link href={`/staff/bills/${bill.id}`} className="grid grid-cols-[3rem_1fr_auto] gap-4 hover:text-gold-300">
                  <span className="font-medium">{bill.tableId}</span>
                  <span>{bill.number}<span className="block text-sm text-ivory-100/65">{clock(bill.createdAt)}</span></span>
                  <span className={`text-right ${bill.status === "void" ? "line-through opacity-60" : ""}`}>
                    {rupees(bill.total)}
                    <span className={`block text-sm ${bill.status === "pending" ? "text-gold-300" : "text-ivory-100/65"}`}>
                      {BILL_STATUS[bill.status]}{bill.status === "pending" && bill.paid > 0 && `, ${rupees(bill.paid)} received`}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
