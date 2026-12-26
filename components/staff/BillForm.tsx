"use client";

import { useRef, useState } from "react";
import { createBill, previewBill, type Amounts } from "@/app/staff/actions";
import { rupees } from "@/lib/staff/format";
import { ActionForm, Field } from "./forms";

type Props = { orderId: string; start: Amounts; servicePercent: number; discountLimit: number; waiting: boolean };

/** The totals come from the same database calculation that will make the bill. */
export function BillForm({ orderId, start, servicePercent, discountLimit, waiting }: Props) {
  const [amounts, setAmounts] = useState(start);
  const [error, setError] = useState<string>();
  const [discounted, setDiscounted] = useState(false);
  const latest = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const preview = (form: HTMLFormElement) => {
    const data = new FormData(form);
    setDiscounted(Number(data.get("discount")) > 0);
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      const turn = ++latest.current;
      const result = await previewBill(data);
      if (turn !== latest.current) return;
      setError(result.error);
      if (result.amounts) setAmounts(result.amounts);
    }, 300);
  };

  return (
    <section>
      <h2 className="staff-heading">Total</h2>
      <Totals amounts={amounts} />
      {waiting && <p role="status" className="mt-5 text-body text-gold-300">Some dishes haven&rsquo;t been served yet. Mark them served first.</p>}
      <div className="mt-8" onChange={(event) => preview((event.target as HTMLInputElement).form!)}>
        <ActionForm action={createBill} hidden={{ order: orderId }} submit="Make the bill" busy="Making the bill…">
          <div className="grid grid-cols-[1fr_9rem] gap-4">
            <Field label="Discount (optional)" hint={discountLimit < 100 ? `Over ${discountLimit}% needs a manager.` : undefined}>
              <input name="discount" inputMode="decimal" pattern="[0-9]+([.][0-9]{1,2})?" title="A number" className="staff-input" />
            </Field>
            <Field label="In">
              <select name="discountType" className="staff-input"><option value="percent">Percent</option><option value="amount">Rupees</option></select>
            </Field>
          </div>
          {discounted && <Field label="Reason for the discount"><input name="reason" required minLength={3} maxLength={200} className="staff-input" /></Field>}
          {servicePercent > 0 && (
            <label className="flex items-start gap-3 text-body">
              <input type="checkbox" name="service" className="mt-1 h-5 w-5 accent-[var(--color-gold-300)]" />
              <span>The guests agreed to a {servicePercent}% service charge<span className="block text-sm text-ivory-100/65">It is voluntary. Ask first, and leave it off if they say no.</span></span>
            </label>
          )}
          {error && <p role="alert" className="text-body text-[#f0b5ad]">{error}</p>}
        </ActionForm>
      </div>
    </section>
  );
}

function Totals({ amounts }: { amounts: Amounts }) {
  const half = amounts.taxPercent / 2;
  const rows: [string, number][] = [
    ["Dishes", amounts.subtotal],
    ...(amounts.discount ? [["Discount", -amounts.discount] as [string, number]] : []),
    ...(amounts.serviceCharge ? [["Service charge", amounts.serviceCharge] as [string, number]] : []),
    [`CGST ${half}%`, amounts.cgst],
    [`SGST ${half}%`, amounts.sgst],
    ...(amounts.roundOff ? [["Rounding", amounts.roundOff] as [string, number]] : []),
  ];
  return (
    <dl aria-live="polite" className="grid grid-cols-[1fr_auto] gap-y-2 text-body tabular-nums">
      {rows.map(([label, amount]) => (
        <div key={label} className="contents"><dt className="text-ivory-100/75">{label}</dt><dd className="text-right">{rupees(amount, true)}</dd></div>
      ))}
      <dt className="mt-2 border-t border-ivory-100/20 pt-3 text-body-lg">To pay</dt>
      <dd className="mt-2 border-t border-ivory-100/20 pt-3 staff-figure text-right">{rupees(amounts.total)}</dd>
    </dl>
  );
}
