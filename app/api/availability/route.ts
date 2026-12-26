import type { NextRequest } from "next/server";
import { isRealDate, SLOTS } from "@/lib/reservations/config";
import type { Availability, TableStatus } from "@/lib/reservations/types";
import { callDatabase } from "@/lib/server/supabase";

/** GET /api/availability?date=2027-01-09&time=19:30 → which tables are free. No guest details, ever. */
export async function GET(request: NextRequest) {
  const date = request.nextUrl.searchParams.get("date") ?? "";
  const time = request.nextUrl.searchParams.get("time") ?? "";
  const noStore = { headers: { "Cache-Control": "no-store" } };

  if (!isRealDate(date) || !(SLOTS as readonly string[]).includes(time)) {
    return Response.json({ code: "INVALID_TIME" }, { status: 400, ...noStore });
  }

  const [result, seats] = await Promise.all([
    callDatabase<{ table_id: string; status: TableStatus }[]>("table_availability", { p_date: date, p_time: time }),
    // How many people each table takes, if a manager has changed it. The plan has the usual numbers.
    callDatabase<Record<string, [number, number]>>("table_seats"),
  ]);
  if (!result.ok) {
    const status = result.code === "NOT_CONNECTED" || result.code === "UNREACHABLE" || result.code === "UNKNOWN" ? 503 : 400;
    return Response.json({ code: result.code, message: result.message }, { status, ...noStore });
  }

  const tables: Availability = Object.fromEntries(result.data.map((row) => [row.table_id, row.status]));
  return Response.json({ tables, seats: seats.ok ? seats.data : null }, noStore);
}
