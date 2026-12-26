import { randomUUID } from "node:crypto";
import { ActionForm } from "@/components/staff/forms";
import { PayForm } from "@/components/staff/PayForm";
import { PrintButton } from "@/components/staff/PrintButton";
import { NotForYou, PageHead, Problem } from "@/components/staff/StaffShell";
import { clock, dayAndTime, rupees } from "@/lib/staff/format";
import { can } from "@/lib/staff/roles";
import { BILL_STATUS, METHODS, type BillDetail } from "@/lib/staff/types";
import { allowed, asStaff } from "@/lib/server/staff";
import { voidBill } from "../../actions";

/** Private and always current, so there is nothing to prepare in advance. */
export const instant = false;

export default async function BillPage({ params }: PageProps<"/staff/bills/[id]">) {
  const { id } = await params;
  const me = await allowed("bill");
  if (!me) return <NotForYou />;
  const result = await asStaff<BillDetail | null>("bill_detail", { p_bill: id });
  if (!result.ok) return <Problem message={result.message} />;
  const bill = result.data;
  if (!bill) return <Problem message="This bill doesn't exist." />;

  const sum = (kind: "payment" | "refund") => bill.payments.filter((item) => item.kind === kind).reduce((total, item) => total + item.amount, 0);
  const received = sum("payment");
  const refunded = sum("refund");
  const manager = can(me.role, "manage");

  return (
    <>
      <div className="no-print">
        <PageHead title={bill.number} note={`Table ${bill.tableId.slice(1)}, ${BILL_STATUS[bill.status].toLowerCase()}${bill.voidReason ? `: ${bill.voidReason}` : ""}`}>
          <PrintButton />
        </PageHead>
      </div>
      <div className="grid items-start gap-12 lg:grid-cols-[22rem_1fr]">
        <Receipt bill={bill} received={received} refunded={refunded} />

        <div className="no-print grid max-w-xl gap-12">
          {bill.status === "pending" && (
            <section>
              <h2 className="staff-heading">Take payment</h2>
              <p className="mb-6 text-body text-ivory-100/75">Record it only after the money has arrived: cash in the till, the card slip printed, or the UPI payment showing in the restaurant&rsquo;s own app.</p>
              <PayForm key={received} billId={bill.id} most={bill.total - received} kind="payment" requestKey={randomUUID()} />
            </section>
          )}
          {bill.payments.length > 0 && (
            <section>
              <h2 className="staff-heading">Payments</h2>
              <ul className="staff-list">
                {bill.payments.map((item) => (
                  <li key={item.id} className="flex justify-between gap-4">
                    <span>
                      {METHODS[item.method]}{item.kind === "refund" && " refund"}
                      <span className="block text-sm text-ivory-100/65">{[clock(item.at), item.by, item.reference, item.reason].filter(Boolean).join(" · ")}</span>
                    </span>
                    <span>{item.kind === "refund" && "−"}{rupees(item.amount)}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {manager && (bill.status === "paid" || bill.status === "partly_refunded") && received > refunded && (
            <details className="staff-details">
              <summary>Record a refund</summary>
              <p className="mb-6 mt-3 text-body text-ivory-100/75">Return the money first, on the card machine, in the UPI app or from the till. This only records it.</p>
              <PayForm key={refunded} billId={bill.id} most={received - refunded} kind="refund" requestKey={randomUUID()} />
            </details>
          )}
          {manager && bill.status === "pending" && received === 0 && (
            <details className="staff-details">
              <summary>Cancel this bill</summary>
              <ActionForm action={voidBill} hidden={{ id: bill.id }} submit="Cancel the bill" busy="Cancelling…" primary={false} className="grid max-w-md gap-4 pt-3">
                <input name="reason" required minLength={3} maxLength={200} placeholder="Reason" aria-label="Reason for cancelling the bill" className="staff-input" />
              </ActionForm>
              <p className="mt-3 text-sm text-ivory-100/65">The order opens again so it can be corrected. The bill number stays on record.</p>
            </details>
          )}
        </div>
      </div>
    </>
  );
}

function Receipt({ bill, received, refunded }: { bill: BillDetail; received: number; refunded: number }) {
  const { restaurant } = bill;
  const row = (label: string, amount: number) => <div className="flex justify-between gap-4"><span>{label}</span><span>{rupees(amount, true)}</span></div>;
  return (
    <article className="receipt" aria-label={`Receipt ${bill.number}`}>
      <header className="text-center">
        <p className="font-display text-2xl tracking-[0.2em]">MAISON</p>
        {restaurant.name.toUpperCase() !== "MAISON" && <p>{restaurant.name}</p>}
        {restaurant.address && <p>{restaurant.address}</p>}
        {restaurant.gstin && <p>GSTIN {restaurant.gstin}</p>}
      </header>
      <hr />
      <p>{bill.status === "void" ? "CANCELLED BILL" : "Bill"} {bill.number}</p>
      <p>{dayAndTime(bill.createdAt)}, table {bill.tableId.slice(1)}, {bill.guests} guests</p>
      <p>Served by {bill.waiter}</p>
      <hr />
      <ul className="grid gap-1.5">
        {bill.lines.map((line, index) => (
          <li key={index} className="flex justify-between gap-4">
            <span>{line.quantity} × {line.name}{line.size && `, ${line.size}`}{line.extras.length > 0 && <small className="block">+ {line.extras.map((extra) => extra.name).join(", ")}</small>}</span>
            <span>{rupees(line.amount, true)}</span>
          </li>
        ))}
      </ul>
      <hr />
      {row("Subtotal", bill.subtotal)}
      {bill.discount > 0 && row("Discount", -bill.discount)}
      {bill.serviceCharge > 0 && row(`Service charge ${bill.serviceChargePercent}% (voluntary)`, bill.serviceCharge)}
      {row(`CGST ${bill.taxPercent / 2}%`, bill.cgst)}
      {row(`SGST ${bill.taxPercent / 2}%`, bill.sgst)}
      {bill.roundOff !== 0 && row("Rounding", bill.roundOff)}
      <hr />
      <div className="flex justify-between gap-4 text-lg font-semibold"><span>Total</span><span>{rupees(bill.total, true)}</span></div>
      {bill.payments.map((item) => <div key={item.id}>{row(`${METHODS[item.method]}${item.kind === "refund" ? " refund" : ""}${item.reference ? ` ${item.reference}` : ""}`, item.kind === "refund" ? -item.amount : item.amount)}</div>)}
      {bill.status !== "void" && <p className="mt-3 text-center font-semibold">{bill.status === "pending" ? `TO PAY ${rupees(bill.total - received, true)}` : refunded > 0 ? BILL_STATUS[bill.status].toUpperCase() : "PAID"}</p>}
      <hr />
      <p className="text-center">{restaurant.footer}</p>
    </article>
  );
}
