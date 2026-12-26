import "server-only";
import { formatDate } from "@/lib/reservations/config";
import type { SavedReservation } from "@/lib/reservations/types";

const escape = (text: string) =>
  text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/**
 * Sends the confirmation through Resend, if it has been set up.
 * Returns whether the email was accepted for delivery, so the page never claims one that wasn't sent.
 */
export async function sendConfirmation(reservation: SavedReservation) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESERVATION_EMAIL_FROM;
  if (!apiKey || !from) return false;

  const lines = [
    ["Reference", reservation.reference],
    ["Table", reservation.tableId],
    ["Date", formatDate(reservation.date)],
    ["Time", reservation.time],
    ["Guests", String(reservation.guests)],
  ];

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: [reservation.email],
        subject: `Your table at MAISON, ${formatDate(reservation.date, "short")} at ${reservation.time}`,
        text: `Dear ${reservation.name},\n\nYour table is reserved.\n\n${lines.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\nTo change or cancel, use your reference and this email address on our website.\n\nMAISON`,
        html: `<div style="background:#0b0a09;color:#f6f1e7;font-family:Georgia,serif;padding:40px 32px;max-width:520px"><p style="letter-spacing:6px;color:#c9a96a;font-size:20px;margin:0 0 32px">MAISON</p><p>Dear ${escape(reservation.name)},</p><p>Your table is reserved.</p><table style="margin:24px 0;border-collapse:collapse;color:#f6f1e7">${lines
          .map(([k, v]) => `<tr><td style="padding:8px 28px 8px 0;color:#c9a96a">${k}</td><td style="padding:8px 0">${escape(v)}</td></tr>`)
          .join("")}</table><p>To change or cancel, use your reference and this email address on our website.</p></div>`,
      }),
      signal: AbortSignal.timeout(8_000),
    });
    if (!response.ok) console.error("[reservations] confirmation email refused:", response.status);
    return response.ok;
  } catch {
    console.error("[reservations] confirmation email could not be sent");
    return false;
  }
}
