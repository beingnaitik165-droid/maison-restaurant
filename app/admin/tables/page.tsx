import { ActionForm, Field } from "@/components/staff/forms";
import { NotForYou, PageHead, Problem } from "@/components/staff/StaffShell";
import { AREAS, type AreaId } from "@/lib/reservations/layout";
import { FLOOR_STATUS, type FloorTable } from "@/lib/staff/types";
import { allowed, asStaff } from "@/lib/server/staff";
import { saveTable } from "../actions";
import { Check } from "../forms";

export default async function TablesPage() {
  if (!(await allowed("manage"))) return <NotForYou />;
  const floor = await asStaff<FloorTable[]>("floor_state");
  if (!floor.ok) return <Problem message={floor.message} />;
  return (
    <>
      <PageHead title="Tables" note="Seats decide which parties can book a table online. Existing reservations are kept." />
      <ul className="staff-list">
        {floor.data.map((table) => (
          <li key={table.id} className="grid items-center gap-x-8 gap-y-3 lg:grid-cols-[12rem_1fr]">
            <p><span className="font-medium">{table.id}</span>, {AREAS[table.area as AreaId]?.name}<span className="block text-sm text-ivory-100/65">{FLOOR_STATUS[table.status]}</span></p>
            <ActionForm action={saveTable} hidden={{ id: table.id }} submit="Save" primary={false} className="flex flex-wrap items-end gap-4">
              <Field label="Most guests"><input name="seats" type="number" min={1} max={20} defaultValue={table.seats} required className="staff-input max-w-24" /></Field>
              <Field label="Fewest guests"><input name="min" type="number" min={1} max={20} defaultValue={table.minGuests} required className="staff-input max-w-24" /></Field>
              <Check name="active" checked={table.status !== "out_of_service"} label="In service" />
            </ActionForm>
          </li>
        ))}
      </ul>
    </>
  );
}
