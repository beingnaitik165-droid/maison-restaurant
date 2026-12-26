import Link from "next/link";
import { OrderPad } from "@/components/staff/OrderPad";
import { NotForYou, PageHead, Problem } from "@/components/staff/StaffShell";
import { Ticket } from "@/components/staff/Ticket";
import type { MenuCategory } from "@/lib/menu/types";
import { clock, plural, rupees } from "@/lib/staff/format";
import { can } from "@/lib/staff/roles";
import type { OrderDetail } from "@/lib/staff/types";
import { allowed, asStaff } from "@/lib/server/staff";

/** Private and always current, so there is nothing to prepare in advance. */
export const instant = false;

export default async function OrderPage({ params }: PageProps<"/staff/orders/[id]">) {
  const { id } = await params;
  const me = await allowed("seeOrders");
  if (!me) return <NotForYou />;
  const [order, menu] = await Promise.all([asStaff<OrderDetail | null>("order_detail", { p_order: id }), asStaff<MenuCategory[]>("menu_json")]);
  if (!order.ok) return <Problem message={order.message} />;
  if (!menu.ok) return <Problem message={menu.message} />;
  if (!order.data) return <Problem message="This order doesn't exist." />;
  const { data } = order;
  const ordering = data.status === "open" && can(me.role, "order");

  return (
    <>
      <PageHead title={`Table ${data.tableId.slice(1)}`} note={`Order ${data.number}, ${plural(data.guests, "guest")}, opened ${clock(data.openedAt)} by ${data.waiter}`}>
        <Link href="/staff/floor" className="area-chip">Floor plan</Link>
        {can(me.role, "bill") && data.status === "open" && data.total > 0 && <Link href={`/staff/bills/new?order=${data.id}`} className="staff-button">Make the bill</Link>}
        {can(me.role, "bill") && data.billId && <Link href={`/staff/bills/${data.billId}`} className="staff-button">Open the bill</Link>}
      </PageHead>
      <div className={ordering ? "grid items-start gap-12 xl:grid-cols-[1fr_24rem]" : "max-w-2xl"}>
        {ordering && <OrderPad orderId={data.id} menu={menu.data} />}
        <section aria-label="Sent to the kitchen" className="xl:col-start-2 xl:row-start-2">
          <div className="mb-4 flex items-baseline justify-between gap-4">
            <h2 className="staff-heading !mb-0">Sent to the kitchen</h2>
            <p>{rupees(data.total)}</p>
          </div>
          {data.tickets.length === 0 ? (
            <p className="text-body text-ivory-100/70">Nothing yet.</p>
          ) : (
            <div className="grid gap-8">
              {data.tickets.map((ticket, index) => (
                <Ticket key={ticket.id} ticket={ticket} title={`Round ${index + 1}, ${clock(ticket.sentAt)}`} role={me.role} editable={data.status === "open"} />
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
