export type TableStatus = "available" | "reserved" | "unavailable";
export type Availability = Record<string, TableStatus>;

/** A reservation as the database returned it. Never built by the website itself. */
export type SavedReservation = {
  reference: string;
  tableId: string;
  name: string;
  email: string;
  guests: number;
  status: "confirmed" | "seated" | "completed" | "no_show" | "cancelled";
  specialRequests: string;
  date: string;
  time: string;
  upcoming: boolean;
};

export type Failure = { ok: false; code: string; message: string };
export type ReservationResult = { ok: true; reservation: SavedReservation; emailed: boolean } | Failure;
