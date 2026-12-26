import { ActionForm, Field } from "@/components/staff/forms";
import { NotForYou, PageHead, Problem } from "@/components/staff/StaffShell";
import { allowed, asStaff } from "@/lib/server/staff";
import { saveSettings } from "../actions";

type Settings = { legalName: string; address: string; gstin: string; taxPercent: number; serviceChargePercent: number; cashierDiscountPercent: number; receiptFooter: string };

export default async function SettingsPage() {
  if (!(await allowed("manage"))) return <NotForYou />;
  const settings = await asStaff<Settings>("settings_json");
  if (!settings.ok) return <Problem message={settings.message} />;
  const { data } = settings;
  return (
    <>
      <PageHead title="Settings" note="Bills already made keep the rates they were made with." />
      <ActionForm action={saveSettings} submit="Save settings" className="grid max-w-2xl gap-7">
        <Field label="Business name on the receipt"><input name="legalName" defaultValue={data.legalName} required minLength={2} maxLength={120} className="staff-input" /></Field>
        <Field label="Address on the receipt"><textarea name="address" defaultValue={data.address} maxLength={300} rows={2} className="staff-input" /></Field>
        <Field label="GSTIN" hint="15 characters. Leave it empty until you are registered.">
          <input name="gstin" defaultValue={data.gstin} maxLength={15} pattern="[0-9]{2}[A-Za-z0-9]{13}" title="15 characters, starting with 2 digits" className="staff-input uppercase" />
        </Field>
        <div className="grid gap-7 sm:grid-cols-3">
          <Field label="GST, percent" hint="Usually 5 for a standalone restaurant. Confirm with an accountant."><Percent name="taxPercent" value={data.taxPercent} max={40} /></Field>
          <Field label="Service charge, percent" hint="0 switches it off. It must be voluntary, so the cashier ticks it only when guests agree."><Percent name="serviceChargePercent" value={data.serviceChargePercent} max={20} /></Field>
          <Field label="Cashier discount limit, percent" hint="Larger discounts need a manager."><Percent name="cashierDiscountPercent" value={data.cashierDiscountPercent} max={100} /></Field>
        </div>
        <Field label="Last line of the receipt"><input name="receiptFooter" defaultValue={data.receiptFooter} maxLength={200} className="staff-input" /></Field>
      </ActionForm>
    </>
  );
}

function Percent({ name, value, max }: { name: string; value: number; max: number }) {
  return <input name={name} type="number" min={0} max={max} step="0.01" defaultValue={value} required className="staff-input" />;
}
