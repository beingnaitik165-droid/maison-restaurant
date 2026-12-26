import { redirect } from "next/navigation";
import { BillForm } from "@/components/staff/BillForm";
import { NotForYou, PageHead, Problem } from "@/components/staff/StaffShell";
import { plural, rupees } from "@/lib/staff/format";
import { can } from "@/lib/staff/roles";
import type { OrderDetail } from "@/lib/staff/types";
import { allowed, asStaff } from "@/lib/server/staff";
import type { Amounts } from "../../actions";

export default async function NewBillPage({ searchParams }: PageProps<"/staff/bills/new">) {
  const { order: id } = await searchParams;
  const me = await allowed("bill");
  if (!me) return <NotForYou />;
  const args = { p_order: String(id) };
  const [order, amounts, settings] = await Promise.all([
    asStaff<OrderDetail | null>("order_detail", args),
    asStaff<Amounts>("bill_amounts", { ...args, p_discount_percent: 0, p_discount_amount: 0, p_service: false }),
    asStaff<{ serviceChargePercent: number; cashierDiscountPercent: number }>("settings_json"),
  ]);
  if (!order.ok) return <Problem message={order.message} />;
  if (!amounts.ok) return <Problem message={amounts.message} />;
  if (!settings.ok) return <Problem message={settings.message} />;
  if (!order.data) return <Problem message="This order doesn't exist." />;
  if (order.data.billId) redirect(`/staff/bills/${order.data.billId}`);
  const items = order.data.tickets.flatMap((ticket) => ticket.items).filter((item) => !item.voided);
  const waiting = order.data.tickets.some((ticket) => ticket.status !== "served" && ticket.status !== "cancelled");

  return (
    <>
      <PageHead title={`Bill for table ${order.data.tableId.slice(1)}`} note={`Order ${order.data.number}, ${plural(order.data.guests, "guest")}`} />
      <div className="grid gap-12 lg:grid-cols-2">
        <section>
          <h2 className="staff-heading">Dishes</h2>
          <ul className="staff-list">
            {items.map((item) => (
              <li key={item.id} className="flex justify-between gap-4">
                <span>{item.quantity} × {item.name}<span className="block text-sm text-ivory-100/70">{[item.size, ...item.extras.map((extra) => extra.name)].filter(Boolean).join(", ")}</span></span>
                <span>{rupees(item.price * item.quantity)}</span>
              </li>
            ))}
          </ul>
        </section>
        <BillForm orderId={order.data.id} start={amounts.data} servicePercent={settings.data.serviceChargePercent}
          discountLimit={can(me.role, "manage") ? 100 : settings.data.cashierDiscountPercent} waiting={waiting} />
      </div>
    </>
  );
}
