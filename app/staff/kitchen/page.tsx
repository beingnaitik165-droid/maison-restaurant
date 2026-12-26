import { ActionButton } from "@/components/staff/forms";
import { NotForYou, PageHead, Problem } from "@/components/staff/StaffShell";
import { ItemText } from "@/components/staff/Ticket";
import { Waiting } from "@/components/staff/Waiting";
import { plural } from "@/lib/staff/format";
import { can } from "@/lib/staff/roles";
import type { KitchenTicket, TicketStatus } from "@/lib/staff/types";
import { allowed, asStaff } from "@/lib/server/staff";
import { advanceTicket } from "../actions";

const COLUMNS: { title: string; statuses: TicketStatus[] }[] = [
  { title: "New", statuses: ["new"] },
  { title: "Cooking", statuses: ["accepted", "preparing"] },
  { title: "Ready to serve", statuses: ["ready"] },
];
const NEXT: Partial<Record<TicketStatus, { value: TicketStatus; label: string }>> = {
  new: { value: "accepted", label: "Accept" },
  accepted: { value: "preparing", label: "Start preparing" },
  preparing: { value: "ready", label: "Ready" },
  ready: { value: "served", label: "Served" },
};

export default async function KitchenPage() {
  const me = await allowed("seeOrders");
  if (!me) return <NotForYou />;
  const board = await asStaff<KitchenTicket[]>("kitchen_board");
  if (!board.ok) return <Problem message={board.message} />;

  return (
    <>
      <PageHead title="Kitchen" note={board.data.length === 0 ? "Nothing waiting." : `${plural(board.data.length, "ticket")} open`} />
      <div className="grid gap-10 lg:grid-cols-3 lg:gap-6">
        {COLUMNS.map((column) => {
          const tickets = board.data.filter((ticket) => column.statuses.includes(ticket.status));
          return (
            <section key={column.title} aria-label={column.title}>
              <h2 className="staff-heading">{column.title} <span className="text-ivory-100/50">{tickets.length}</span></h2>
              <div className="grid gap-4">
                {tickets.map((ticket) => {
                  const step = NEXT[ticket.status]!;
                  const mine = step.value === "served" ? can(me.role, "order") : can(me.role, "cook");
                  return (
                    <article key={ticket.id} className="border border-ivory-100/18 bg-[#12100e] p-5">
                      <header className="flex items-baseline justify-between gap-3">
                        <h3 className="font-display text-3xl">{ticket.tableId}</h3>
                        <Waiting since={ticket.status === "ready" ? (ticket.readyAt ?? ticket.sentAt) : ticket.sentAt} />
                      </header>
                      <p className="text-sm text-ivory-100/65">Order {ticket.orderNumber}, {ticket.waiter}{ticket.status === "preparing" && ", preparing"}</p>
                      <ul className="mt-4 grid gap-3 text-body-lg">
                        {ticket.items.map((item) => <li key={item.id}><ItemText item={item} /></li>)}
                      </ul>
                      {mine && <div className="mt-5"><ActionButton action={advanceTicket} hidden={{ id: ticket.id, value: step.value }} label={step.label} name={`${step.label}: ${ticket.tableId}`} primary /></div>}
                    </article>
                  );
                })}
                {tickets.length === 0 && <p className="text-body text-ivory-100/60">None</p>}
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
