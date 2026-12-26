import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { formatDate, isRealDate, restaurantDate } from "@/lib/reservations/config";
import { AREAS, tableById } from "@/lib/reservations/layout";
import type { SavedReservation } from "@/lib/reservations/types";
import { currentUserIsStaff } from "@/lib/server/staff";
import { callDatabase, isConnected } from "@/lib/server/supabase";
import { signOut } from "./actions";
import { SignInForm, StatusButtons, TableToggle } from "./forms";

export const metadata: Metadata = { title: "Reservation book — MAISON", robots: { index: false, follow: false } };

type Day = {
  reservations: (SavedReservation & { id: string; phone: string })[];
  tables: { id: string; seats: number; active: boolean }[];
};

export default function AdminPage({ searchParams }: PageProps<"/admin">) {
  return (
    <main id="main" data-tone="dark" className="surface-ink min-h-svh px-[var(--spacing-gutter)] pb-24 pt-36 lg:pt-44">
      <div className="mx-auto max-w-[var(--container-maison)]">
        <Suspense fallback={<p className="text-body-lg text-ivory-100/80">Opening the book…</p>}>
          <Book searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function Book({ searchParams }: Pick<PageProps<"/admin">, "searchParams">) {
  const query = await searchParams;

  if (!isConnected) {
    return <p className="max-w-xl text-body-lg">Reservations aren&rsquo;t connected to a database yet. Follow supabase/README.md to set it up.</p>;
  }
  if (!(await currentUserIsStaff())) {
    return (
      <>
        <h1 className="type-statement mb-12">Staff sign-in</h1>
        <SignInForm />
      </>
    );
  }

  const asked = typeof query.date === "string" ? query.date : "";
  const date = isRealDate(asked) ? asked : restaurantDate();
  const result = await callDatabase<Day>("staff_day", { p_date: date });
  if (!result.ok) return <p role="alert">{result.message}</p>;

  const { reservations, tables } = result.data;
  const live = reservations.filter((item) => item.status === "confirmed" || item.status === "seated");
  const nextDay = (days: number) => new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-8">
        <div>
          <p className="eyebrow">Reservation book</p>
          <h1 className="type-statement mt-4">{formatDate(date)}</h1>
          <p className="mt-4 text-body-lg text-ivory-100/80">
            {live.length} {live.length === 1 ? "reservation" : "reservations"}, {live.reduce((sum, item) => sum + item.guests, 0)} guests
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link className="area-chip" href={`/admin?date=${nextDay(-1)}`}>Previous day</Link>
          <Link className="area-chip" href="/admin">Today</Link>
          <Link className="area-chip" href={`/admin?date=${nextDay(1)}`}>Next day</Link>
          <form action={signOut}>
            <button className="area-chip">Sign out</button>
          </form>
        </div>
      </div>

      {reservations.length === 0 ? (
        <p className="mt-16 border-t border-ivory-100/15 pt-8 text-body-lg text-ivory-100/80">No reservations for this day.</p>
      ) : (
        <ul className="mt-16 border-t border-ivory-100/15">
          {reservations.map((item) => {
            const table = tableById(item.tableId);
            const over = item.status === "cancelled" || item.status === "no_show";
            return (
              <li key={item.id} className="grid gap-x-8 gap-y-4 border-b border-ivory-100/15 py-6 text-body lg:grid-cols-[5rem_1.2fr_1.5fr_16rem] lg:items-start">
                <p className="font-display text-3xl leading-none">{item.time}</p>
                <div>
                  <p className={`text-body-lg ${over ? "line-through opacity-70" : ""}`}>
                    {item.name}, {item.guests} {item.guests === 1 ? "guest" : "guests"}
                  </p>
                  <p className="mt-1 text-ivory-100/70">
                    {item.tableId}
                    {table && ` · ${AREAS[table.area].name}`} · {item.status.replace("_", "-")}
                  </p>
                </div>
                <div className="break-words text-ivory-100/80">
                  <p>
                    {item.phone} · {item.email}
                  </p>
                  <p className="mt-1 text-ivory-100/60">{item.reference}</p>
                  {item.specialRequests && <p className="mt-3 border-l border-gold-300/60 pl-4 text-ivory-100">{item.specialRequests}</p>}
                </div>
                <StatusButtons id={item.id} status={item.status} who={`${item.name} at ${item.time}`} />
              </li>
            );
          })}
        </ul>
      )}

      <h2 className="eyebrow mt-20">Tables in service</h2>
      <p className="mt-3 text-body text-ivory-100/70">Press a table to take it out of service or bring it back. Existing reservations are kept.</p>
      <div className="mt-6 flex flex-wrap gap-2">
        {tables.map((table) => (
          <TableToggle key={table.id} id={table.id} active={table.active} />
        ))}
      </div>
    </>
  );
}
