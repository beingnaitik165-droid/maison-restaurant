import { advanceTicket, voidItem } from "@/app/staff/actions";
import { DietMark } from "@/components/menu/DietMark";
import { rupees } from "@/lib/staff/format";
import { can, type Role } from "@/lib/staff/roles";
import { TICKET_STATUS, type OrderDetail, type OrderItem } from "@/lib/staff/types";
import { ActionButton, ActionForm } from "./forms";

export function ItemText({ item }: { item: OrderItem }) {
  return (
    <span className={item.voided ? "line-through opacity-60" : ""}>
      <span className="font-medium">{item.quantity} × {item.name}</span>
      {item.size && <span>, {item.size}</span>}
      {item.extras.length > 0 && <span className="block text-sm text-ivory-100/80">+ {item.extras.map((extra) => extra.name).join(", ")}</span>}
      {item.note && <span className="block text-sm text-gold-300">{item.note}</span>}
      {item.voided && <span className="block text-sm">Removed: {item.voidReason}</span>}
    </span>
  );
}

/** One round sent to the kitchen, as the waiter sees it. */
export function Ticket({ ticket, title, role, editable }: { ticket: OrderDetail["tickets"][number]; title: string; role: Role; editable: boolean }) {
  const mayRemove = editable && can(role, "order") && (ticket.status === "new" || can(role, "manage"));
  return (
    <article>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-ui text-body font-medium">{title}</h3>
        <p className={ticket.status === "ready" ? "font-medium text-[var(--status-available)]" : "text-ivory-100/70"}>{TICKET_STATUS[ticket.status]}</p>
      </header>
      <ul className="staff-list mt-2">
        {ticket.items.map((item) => (
          <li key={item.id} className="!py-3">
            <div className="grid grid-cols-[1rem_1fr_auto] gap-3">
              <span className="pt-1"><DietMark diet={item.diet} /></span>
              <ItemText item={item} />
              <span>{rupees(item.price * item.quantity)}</span>
            </div>
            {mayRemove && !item.voided && (
              <details className="staff-details ml-7 text-sm">
                <summary className="text-ivory-100/70">Remove</summary>
                <ActionForm action={voidItem} hidden={{ id: item.id }} submit="Remove dish" busy="Removing…" primary={false} className="flex flex-wrap items-center gap-3 pb-2">
                  <input name="reason" required minLength={3} maxLength={200} placeholder="Reason" aria-label={`Reason for removing ${item.name}`} className="staff-input max-w-56" />
                </ActionForm>
              </details>
            )}
          </li>
        ))}
      </ul>
      {ticket.status === "ready" && can(role, "order") && (
        <div className="mt-4"><ActionButton action={advanceTicket} hidden={{ id: ticket.id, value: "served" }} label="Mark as served" primary /></div>
      )}
    </article>
  );
}
