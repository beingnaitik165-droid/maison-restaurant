/**
 * Booking rules shown on the website. The database has the final say:
 * the same values live in the restaurant_settings table (see supabase/migrations).
 */
export const TIME_ZONE = "Asia/Kolkata";
export const SLOTS = ["17:30", "18:00", "18:30", "19:00", "19:30", "20:00", "20:30", "21:00"] as const;
export const SEATING_MINUTES = 120;
export const BOOKING_WINDOW_DAYS = 60;
export const MAX_GUESTS = 10;

/** Date in the restaurant's time zone as YYYY-MM-DD, wherever the visitor is. */
export function restaurantDate(offsetDays = 0) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(Date.now() + offsetDays * 86_400_000);
}

/** Current time in the restaurant as HH:MM. */
export function restaurantTime() {
  return new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, hour: "2-digit", minute: "2-digit" }).format(Date.now());
}

export function isRealDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

/** "2027-01-09" → "Saturday 9 January 2027" */
export function formatDate(value: string, style: "long" | "short" = "long") {
  if (!isRealDate(value)) return value;
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    weekday: style === "long" ? "long" : "short",
    day: "numeric",
    month: style === "long" ? "long" : "short",
    ...(style === "long" && { year: "numeric" }),
  }).format(new Date(`${value}T00:00:00Z`));
}
