import { TIME_ZONE } from "@/lib/reservations/config";

/** Paise to rupees: 42500 → "₹425", 42550 → "₹425.50" */
export function rupees(paise: number, exact = false) {
  const digits = exact || paise % 100 !== 0 ? 2 : 0;
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: digits, maximumFractionDigits: digits }).format(paise / 100);
}

/** What someone typed ("425", "425.50") to paise. Null if it isn't an amount. */
export function toPaise(text: string) {
  const clean = text.replace(/[₹,\s]/g, "");
  return /^\d{1,7}(\.\d{1,2})?$/.test(clean) ? Math.round(Number(clean) * 100) : null;
}

export const clock = (iso: string) => new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

export const dayAndTime = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

export const hours = (minutes: number) => `${Math.floor(minutes / 60)} h ${String(Math.round(minutes % 60)).padStart(2, "0")} min`;

export const addDays = (date: string, days: number) => new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

export const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;
