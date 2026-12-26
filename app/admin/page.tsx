import Link from "next/link";
import { NotForYou, PageHead, Problem } from "@/components/staff/StaffShell";
import { formatDate, isRealDate, restaurantDate } from "@/lib/reservations/config";
import { addDays, hours, plural, rupees } from "@/lib/staff/format";
import { ROLES, type Role } from "@/lib/staff/roles";
import { METHODS } from "@/lib/staff/types";
import { allowed, asStaff } from "@/lib/server/staff";

type Report = {
  bills: number; guests: number; gross: number; discounts: number; serviceCharge: number; tax: number; billed: number; refunded: number;
  days: { date: string; bills: number; total: number; refunded: number }[];
  methods: { method: keyof typeof METHODS; received: number | null; refunded: number }[];
  categories: { name: string; quantity: number; amount: number }[];
  dishes: { name: string; quantity: number; amount: number }[];
  staff: { id: string; name: string; role: Role; tables: number; orders: number; minutes: number }[];
};

const PERIODS = { day: "Day", week: "Week", month: "Month" } as const;

function range(period: keyof typeof PERIODS, date: string) {
  if (period === "day") return [date, date];
  if (period === "week") {
    const monday = addDays(date, -((new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7));
    return [monday, addDays(monday, 6)];
  }
  const first = `${date.slice(0, 7)}-01`;
  return [first, addDays(`${addDays(first, 32).slice(0, 7)}-01`, -1)];
}

export default async function ReportsPage({ searchParams }: PageProps<"/admin">) {
  const query = await searchParams;
  if (!(await allowed("manage"))) return <NotForYou />;
  const period = typeof query.period === "string" && query.period in PERIODS ? (query.period as keyof typeof PERIODS) : "day";
  const today = restaurantDate();
  const date = typeof query.date === "string" && isRealDate(query.date) ? query.date : today;
  const [from, to] = range(period, date);
  const report = await asStaff<Report>("sales_report", { p_from: from, p_to: to });
  if (!report.ok) return <Problem message={report.message} />;
  const { data } = report;
  const net = data.billed - data.refunded;
  const highest = Math.max(1, ...data.days.map((day) => day.total));
  const link = (next: string, to: string = period) => `/admin?period=${to}&date=${next}`;

  return (
    <>
      <PageHead title="Reports" note={from === to ? formatDate(from) : `${formatDate(from, "short")} to ${formatDate(to, "short")}`}>
        {(Object.keys(PERIODS) as (keyof typeof PERIODS)[]).map((item) => (
          <Link key={item} href={link(date, item)} className="area-chip aria-[current]:border-gold-300 aria-[current]:text-gold-300" aria-current={item === period ? "true" : undefined}>{PERIODS[item]}</Link>
        ))}
        <Link className="area-chip" href={link(addDays(from, -1))}>Earlier</Link>
        {to < today && <Link className="area-chip" href={link(addDays(to, 1))}>Later</Link>}
      </PageHead>

      <dl className="staff-figures">
        <Figure label="Sales after refunds" value={rupees(net)} note={data.refunded ? `${rupees(data.billed)} billed, ${rupees(data.refunded)} refunded` : "No refunds"} />
        <Figure label="Paid bills" value={String(data.bills)} note={data.bills ? `${rupees(Math.round(data.billed / data.bills))} on average` : "None yet"} />
        <Figure label="Guests" value={String(data.guests)} note={data.guests ? `${rupees(Math.round(data.billed / data.guests))} each` : "None yet"} />
        <Figure label="GST collected" value={rupees(data.tax)} note="Before any refunds. Check with your accountant." />
        <Figure label="Discounts" value={rupees(data.discounts)} note={data.serviceCharge ? `Service charge ${rupees(data.serviceCharge)}` : "No service charge"} />
      </dl>

      {data.days.length > 1 && (
        <section className="mt-14">
          <h2 className="staff-heading">Day by day</h2>
          <table className="staff-table">
            <thead><tr><th scope="col">Day</th><th scope="col" className="w-1/2">Sales</th><th scope="col" data-number>Bills</th><th scope="col" data-number>Total</th></tr></thead>
            <tbody>
              {data.days.filter((day) => day.date <= today).map((day) => (
                <tr key={day.date}>
                  <td><Link href={`/admin?period=day&date=${day.date}`} className="hover:text-gold-300">{formatDate(day.date, "short")}</Link></td>
                  <td><span aria-hidden="true" className="block h-3 bg-gold-300" style={{ width: `${(day.total / highest) * 100}%` }} /></td>
                  <td data-number>{day.bills}</td>
                  <td data-number>{rupees(day.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      <div className="mt-14 grid gap-14 xl:grid-cols-2">
        <Table title="Payments" head={["Method", "Received", "Refunded"]} rows={data.methods.map((item) => [METHODS[item.method], rupees(item.received ?? 0), rupees(item.refunded)])} />
        <Table title="Best sellers" head={["Dish", "Sold", "Before tax"]} rows={data.dishes.map((item) => [item.name, String(item.quantity), rupees(item.amount)])} />
        <Table title="By category" head={["Category", "Sold", "Before tax"]} rows={data.categories.map((item) => [item.name, String(item.quantity), rupees(item.amount)])} />
        <Table title="Team" head={["Name", "Tables", "Orders", "Hours"]} rows={data.staff.filter((item) => item.tables || item.orders || item.minutes).map((item) => [`${item.name}, ${ROLES[item.role].toLowerCase()}`, String(item.tables), String(item.orders), hours(item.minutes)])} />
      </div>
      <p className="mt-10 max-w-2xl text-sm text-ivory-100/65">
        Sales count on the day a bill is fully paid, and refunds on the day they are recorded. {plural(data.bills, "bill")} in this report.
      </p>
    </>
  );
}

function Figure({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div>
      <dt className="text-sm text-ivory-100/70">{label}</dt>
      <dd className="staff-figure mt-2">{value}</dd>
      <dd className="mt-3 text-sm text-ivory-100/70">{note}</dd>
    </div>
  );
}

function Table({ title, head, rows }: { title: string; head: string[]; rows: string[][] }) {
  return (
    <section>
      <h2 className="staff-heading">{title}</h2>
      {rows.length === 0 ? (
        <p className="text-body text-ivory-100/70">Nothing in this period.</p>
      ) : (
        <table className="staff-table">
          <thead><tr>{head.map((cell, index) => <th key={cell} scope="col" data-number={index > 0 || undefined}>{cell}</th>)}</tr></thead>
          <tbody>{rows.map((row) => <tr key={row[0]}>{row.map((cell, index) => <td key={index} data-number={index > 0 || undefined}>{cell}</td>)}</tr>)}</tbody>
        </table>
      )}
    </section>
  );
}
