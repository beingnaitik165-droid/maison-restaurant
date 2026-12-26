import { StaffFloor } from "@/components/staff/StaffFloor";
import { PageHead, Problem } from "@/components/staff/StaffShell";
import type { FloorTable } from "@/lib/staff/types";
import { allowed, asStaff } from "@/lib/server/staff";

export default async function FloorPage() {
  const me = await allowed();
  if (!me) return null;
  const floor = await asStaff<FloorTable[]>("floor_state");
  if (!floor.ok) return <Problem message={floor.message} />;
  return (
    <>
      <PageHead title="Floor" />
      <StaffFloor tables={floor.data} role={me.role} />
    </>
  );
}
