import type { Diet } from "@/lib/menu/types";

export type FloorStatus = "available" | "reserved" | "arrived" | "occupied" | "food_preparing" | "bill_requested" | "cleaning" | "out_of_service";

export const FLOOR_STATUS: Record<FloorStatus, string> = {
  available: "Available",
  reserved: "Reserved",
  arrived: "Arrived",
  occupied: "Occupied",
  food_preparing: "Food preparing",
  bill_requested: "Bill requested",
  cleaning: "Cleaning",
  out_of_service: "Out of service",
};

export type FloorTable = {
  id: string; area: string; seats: number; minGuests: number; since: string; status: FloorStatus; ready: number;
  orderId: string | null; orderNumber: number | null; orderStatus: "open" | "billed" | null; guests: number | null; total: number | null;
  guestName: string | null; requests: string | null;
  next: { id: string; time: string; guests: number; arrived: boolean; name: string | null; requests: string | null } | null;
};

export type Booking = {
  id: string; reference: string; tableId: string; name: string; email: string | null; phone: string | null; guests: number; requests: string;
  status: "confirmed" | "seated" | "completed" | "no_show" | "cancelled"; source: "online" | "staff" | "walk_in"; arrived: boolean; date: string; time: string;
};

export type TicketStatus = "new" | "accepted" | "preparing" | "ready" | "served" | "cancelled";
export const TICKET_STATUS: Record<TicketStatus, string> = {
  new: "Waiting for the kitchen", accepted: "Accepted", preparing: "Preparing", ready: "Ready to serve", served: "Served", cancelled: "Cancelled",
};

export type OrderItem = {
  id: string; name: string; size: string | null; extras: { name: string; price: number }[]; diet: Diet; price: number; quantity: number;
  note: string; voided: boolean; voidReason: string | null;
};

export type OrderDetail = {
  id: string; number: number; tableId: string; guests: number; status: "open" | "billed" | "paid" | "cancelled"; openedAt: string; waiter: string;
  billId: string | null; total: number; tickets: { id: string; status: TicketStatus; sentAt: string; sentBy: string; items: OrderItem[] }[];
};

export type KitchenTicket = { id: string; status: TicketStatus; sentAt: string; readyAt: string | null; tableId: string; orderNumber: number; waiter: string; items: OrderItem[] };

export type BillStatus = "pending" | "paid" | "partly_refunded" | "refunded" | "void";
export const BILL_STATUS: Record<BillStatus, string> = { pending: "Waiting for payment", paid: "Paid", partly_refunded: "Partly refunded", refunded: "Refunded", void: "Void" };

export const METHODS = { cash: "Cash", card: "Card", upi: "UPI", other: "Other" } as const;

export type BillDetail = {
  id: string; number: string; status: BillStatus; orderId: string; orderNumber: number; tableId: string; guests: number; waiter: string; cashier: string;
  createdAt: string; paidAt: string | null; subtotal: number; discount: number; discountReason: string; serviceCharge: number; serviceChargePercent: number;
  taxPercent: number; cgst: number; sgst: number; roundOff: number; total: number; voidReason: string | null;
  lines: { name: string; size: string | null; extras: { name: string }[]; price: number; quantity: number; amount: number }[];
  payments: { id: string; kind: "payment" | "refund"; method: keyof typeof METHODS; amount: number; reference: string; reason: string; at: string; by: string }[];
  restaurant: { name: string; address: string; gstin: string; footer: string };
};

export type Member = { id: string; name: string; role: import("./roles").Role; email: string; phone: string; active: boolean };
