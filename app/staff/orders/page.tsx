import Link from "next/link";
import { DayPicker, NotForYou, PageHead, Problem } from "@/components/staff/StaffShell";
import { formatDate, isRealDate, restaurantDate } from "@/lib/reservations/config";
import { addDays, clock, plural, rupees } from "@/lib/staff/format";
import type { OrderDetail } from "@/lib/staff/types";
import { allowed, asStaff } from "@/lib/server/staff";

type Row = Pick<OrderDetail, "id" | "number" | "tableId" | "guests" | "status" | "openedAt" | "waiter" | "total"> & { items: number };
const STATUS: Record<Row["status"], string> = { open: "Open", billed: "Billed", paid: "Paid", cancelled: "Closed without order" };

export default async function OrdersPage({ searchParams }: PageProps<"/staff/orders">) {
  const query = await searchParams;
  if (!(await allowed("seeOrders"))) return <NotForYou />;
  const today = restaurantDate();
  const date = typeof query.date === "string" && isRealDate(query.date) && query.date <= today ? query.date : today;
  const orders = await asStaff<Row[]>("order_history", { p_date: date });
  if (!orders.ok) return <Problem message={orders.message} />;
  const open = orders.data.filter((order) => order.status === "open" || order.status === "billed");
  const closed = orders.data.filter((order) => !open.includes(order));

  return (
    <>
      <PageHead title="Orders" note={formatDate(date)}>
        <DayPicker base="/staff/orders" date={date} today={today} previous={addDays(date, -1)} next={addDays(date, 1)} />
      </PageHead>
      {date === today && <List title="Open now" rows={open} empty="No open orders. Seat guests on the floor plan to start one." />}
      <List title={date === today ? "Finished today" : "Finished"} rows={closed} empty="No finished orders." />
    </>
  );
}

function List({ title, rows, empty }: { title: string; rows: Row[]; empty: string }) {
  return (
    <section className="mb-12">
      <h2 className="staff-heading">{title}</h2>
      {rows.length === 0 ? (
        <p className="text-body text-ivory-100/70">{empty}</p>
      ) : (
        <ul className="staff-list">
          {rows.map((order) => (
            <li key={order.id}>
              <Link href={`/staff/orders/${order.id}`} className="grid grid-cols-[3rem_1fr_auto] gap-4 hover:text-gold-300">
                <span className="font-medium">{order.tableId}</span>
                <span>
                  Order {order.number}, {plural(order.guests, "guest")}
                  <span className="block text-sm text-ivory-100/65">{clock(order.openedAt)} · {order.waiter} · {plural(order.items, "dish", "dishes")}</span>
                </span>
                <span className="text-right">{rupees(order.total)}<span className="block text-sm text-ivory-100/65">{STATUS[order.status]}</span></span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
