"use client";

import { useState } from "react";
import { recordPayment, recordRefund } from "@/app/staff/actions";
import { rupees } from "@/lib/staff/format";
import { METHODS } from "@/lib/staff/types";
import { ActionForm, Field } from "./forms";

type Props = { billId: string; most: number; kind: "payment" | "refund"; requestKey: string };

export function PayForm({ billId, most, kind, requestKey }: Props) {
  const [method, setMethod] = useState<keyof typeof METHODS>("cash");
  // One key per form, kept when the page refreshes. If the button is pressed twice, or the signal drops, the payment is still counted once.
  const [key] = useState(requestKey);
  return (
    <ActionForm action={kind === "payment" ? recordPayment : recordRefund} hidden={{ bill: billId, key }} submit={kind === "payment" ? "Record payment" : "Record refund"}>
      <fieldset className="flex flex-wrap gap-2">
        <legend className="mb-2 text-sm text-ivory-100/70">{kind === "payment" ? "Paid by" : "Returned by"}</legend>
        {(Object.keys(METHODS) as (keyof typeof METHODS)[]).map((item) => (
          <label key={item} className="area-chip cursor-pointer has-checked:border-gold-300 has-checked:bg-gold-300 has-checked:text-ink-900 has-focus-visible:outline">
            <input type="radio" name="method" value={item} checked={method === item} onChange={() => setMethod(item)} className="sr-only" />
            {METHODS[item]}
          </label>
        ))}
      </fieldset>
      <Field label="Amount in rupees" hint={kind === "payment" ? `${rupees(most)} left to pay. Enter less to split the bill.` : `Up to ${rupees(most)}.`}>
        <input name="amount" inputMode="decimal" required pattern="[0-9]+([.][0-9]{1,2})?" title="An amount, for example 450" defaultValue={kind === "payment" ? most / 100 : ""} className="staff-input" />
      </Field>
      {method !== "cash" && (
        <Field label={method === "upi" ? "UPI transaction number" : method === "card" ? "Card slip number" : "Reference"}>
          <input name="reference" required={kind === "payment"} minLength={4} maxLength={60} autoComplete="off" className="staff-input" />
        </Field>
      )}
      {kind === "refund" && <Field label="Reason"><input name="reason" required minLength={3} maxLength={200} className="staff-input" /></Field>}
    </ActionForm>
  );
}
