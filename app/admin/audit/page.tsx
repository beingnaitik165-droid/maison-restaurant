import Link from "next/link";
import { NotForYou, PageHead, Problem } from "@/components/staff/StaffShell";
import { dayAndTime, rupees } from "@/lib/staff/format";
import { allowed, asStaff } from "@/lib/server/staff";

type Entry = { id: number; at: string; who: string; action: string; entity: string; entityId: string; details: Record<string, unknown> };

const MONEY = ["amount", "total", "oldPrice", "newPrice"];
const words = (key: string) => key.replace(/([A-Z])/g, " $1").toLowerCase();
const show = (key: string, value: unknown) => (MONEY.includes(key) && typeof value === "number" ? rupees(value) : typeof value === "boolean" ? (value ? "yes" : "no") : String(value));

export default async function HistoryPage({ searchParams }: PageProps<"/admin/audit">) {
  const { before } = await searchParams;
  if (!(await allowed("manage"))) return <NotForYou />;
  const entries = await asStaff<Entry[]>("audit_page", { p_before: /^\d{1,15}$/.test(String(before)) ? Number(before) : null });
  if (!entries.ok) return <Problem message={entries.message} />;
  return (
    <>
      <PageHead title="History" note="Who changed what. Nobody can edit or delete these entries here." />
      {entries.data.length === 0 && <p className="text-body text-ivory-100/70">Nothing recorded yet.</p>}
      <ul className="staff-list">
        {entries.data.map((entry) => (
          <li key={entry.id} className="grid gap-x-6 gap-y-1 sm:grid-cols-[9rem_1fr]">
            <span className="text-ivory-100/65">{dayAndTime(entry.at)}</span>
            <span>
              {entry.who} {entry.action} {entry.entity} <span className="font-medium">{entry.entityId}</span>
              <span className="block text-sm text-ivory-100/70">{Object.entries(entry.details).map(([key, value]) => `${words(key)}: ${show(key, value)}`).join(", ")}</span>
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-6 flex gap-2">
        {before && <Link href="/admin/audit" className="area-chip">Newest</Link>}
        {entries.data.length === 50 && <Link href={`/admin/audit?before=${entries.data[49].id}`} className="area-chip">Older</Link>}
      </div>
    </>
  );
}
