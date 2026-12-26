"use client";

import { Check, X } from "lucide-react";
import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { createReservation } from "@/app/reserve/actions";
import { useSmoothScroll } from "@/components/motion/SmoothScroll";
import { PhotoFrame } from "@/components/site/PhotoFrame";
import { formatDate } from "@/lib/reservations/config";
import { AREAS, tableById, type DiningTable } from "@/lib/reservations/layout";
import { messageFor } from "@/lib/reservations/messages";
import type { Failure, ReservationResult } from "@/lib/reservations/types";
import type { Evening } from "./EveningFields";

type ReservationDialogProps = {
  table: DiningTable;
  evening: Evening;
  /** `changed` is true when availability should be fetched again. */
  onClose: (outcome: { changed: boolean; confirmed: boolean }) => void;
};

type Confirmed = Extract<ReservationResult, { ok: true }>;

const STEPS = ["Evening", "Table", "Details", "Confirmed"];

/** Guest details, then the confirmation. The confirmation is drawn only from what the database returned. */
export function ReservationDialog({ table, evening, onClose }: ReservationDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [confirmed, setConfirmed] = useState<Confirmed | null>(null);
  const [problem, setProblem] = useState<Failure | null>(null);
  const [sending, startSending] = useTransition();
  const { lock, unlock } = useSmoothScroll();
  const area = AREAS[table.area];

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    lock();
    return () => {
      unlock();
      element?.close();
    };
  }, [lock, unlock]);

  const close = () => {
    if (sending) return; // the answer decides what happens next
    onClose({ changed: Boolean(confirmed) || problem?.code === "TABLE_TAKEN" || problem?.code === "TABLE_UNAVAILABLE", confirmed: Boolean(confirmed) });
  };

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setProblem(null);
    startSending(async () => {
      try {
        const result = await createReservation(form);
        if (result.ok) setConfirmed(result);
        else setProblem(result);
      } catch {
        setProblem({ ok: false, code: "UNREACHABLE", message: messageFor("UNREACHABLE") });
      }
    });
  }

  const step = confirmed ? 3 : 2;

  return (
    <dialog
      ref={dialog}
      aria-labelledby="reservation-title"
      className="reservation-dialog"
      data-lenis-prevent
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      <div className="grid min-h-full lg:grid-cols-[5fr_7fr]">
        <div className="relative h-52 overflow-hidden lg:sticky lg:top-0 lg:h-svh">
          <PhotoFrame photo={area.views[1]} sizes="(min-width: 1024px) 42vw, 100vw" className="dialog-photo h-full w-full" />
          <div className="title-shade absolute inset-x-0 bottom-0 h-3/4" />
          <div className="absolute inset-x-6 bottom-6 lg:inset-x-10 lg:bottom-10">
            <p className="eyebrow">{area.name}</p>
            <p className="type-statement mt-3">Table {table.id.slice(1)}</p>
            <p className="mt-3 text-body-lg text-ivory-100/85">
              {formatDate(evening.date, "short")}, {evening.time} · {evening.guests} {evening.guests === 1 ? "guest" : "guests"}
            </p>
          </div>
        </div>

        <div className="relative flex flex-col px-6 pb-12 pt-8 lg:px-[5vw] lg:pb-16 lg:pt-10">
          <div className="flex items-center justify-between gap-6">
            <ol className="flex flex-1 gap-3" aria-label="Progress">
              {STEPS.map((label, index) => (
                <li key={label} aria-current={index === step ? "step" : undefined} className="progress-step" data-done={index <= step}>
                  <span className="max-sm:sr-only">{label}</span>
                </li>
              ))}
            </ol>
            <button type="button" className="plan-control" aria-label={confirmed ? "Close" : "Back to the floor plan"} onClick={close} disabled={sending}>
              <X size={18} strokeWidth={1.5} />
            </button>
          </div>

          {confirmed ? (
            <Confirmation result={confirmed} onClose={close} />
          ) : (
            <form onSubmit={submit} className="mt-12 lg:mt-16">
              <h2 id="reservation-title" className="type-statement">
                Who should we <em className="italic text-gold-300">expect?</em>
              </h2>

              <input type="hidden" name="table" value={table.id} />
              <input type="hidden" name="date" value={evening.date} />
              <input type="hidden" name="time" value={evening.time} />
              <input type="hidden" name="guests" value={evening.guests} />
              {/* Spam trap: invisible to people, tempting to bots. */}
              <div aria-hidden="true" className="absolute -left-[9999px]">
                <label>
                  Website
                  <input name="website" tabIndex={-1} autoComplete="off" />
                </label>
              </div>

              <div className="mt-12 grid gap-x-10 gap-y-10 sm:grid-cols-2">
                <label className="flex flex-col gap-2 sm:col-span-2">
                  <span className="eyebrow">Full name</span>
                  <input name="name" autoComplete="name" required minLength={2} maxLength={80} className="field-input" />
                </label>
                <label className="flex flex-col gap-2">
                  <span className="eyebrow">Email</span>
                  <input name="email" type="email" autoComplete="email" required maxLength={254} className="field-input" />
                </label>
                <label className="flex flex-col gap-2">
                  <span className="eyebrow">Phone</span>
                  <input name="phone" type="tel" autoComplete="tel" required minLength={7} maxLength={20} pattern="[0-9+\(\) .\-]{7,20}" title="Digits, spaces and + ( ) - . only" className="field-input" />
                </label>
                <label className="flex flex-col gap-2 sm:col-span-2">
                  <span className="eyebrow">Allergies or special requests (optional)</span>
                  <textarea name="requests" rows={2} maxLength={500} className="field-input resize-none" />
                </label>
              </div>

              <div aria-live="assertive">
                {problem && <p className="status-in mt-8 border-l-2 border-[#e08a80] pl-5 text-body text-[#f0b5ad]">{problem.message}</p>}
              </div>

              <div className="mt-10 flex flex-wrap items-center gap-6">
                <button type="submit" className="btn-maison" disabled={sending}>
                  {sending ? "Saving your table…" : "Confirm reservation"}
                </button>
                {(problem?.code === "TABLE_TAKEN" || problem?.code === "TABLE_UNAVAILABLE") && (
                  <button type="button" onClick={close} className="py-3 text-label uppercase tracking-[var(--text-label--letter-spacing)] underline decoration-gold-300 underline-offset-8">
                    Choose another table
                  </button>
                )}
              </div>
              <p className="mt-8 max-w-md text-body text-ivory-100/60">We use these details only to look after your reservation.</p>
            </form>
          )}
        </div>
      </div>
    </dialog>
  );
}

function Confirmation({ result, onClose }: { result: Confirmed; onClose: () => void }) {
  const { reservation, emailed } = result;
  const table = tableById(reservation.tableId);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => heading.current?.focus(), []);

  return (
    <div className="status-in mt-12 lg:mt-16">
      <span className="flex h-14 w-14 items-center justify-center rounded-full border border-gold-300 text-gold-300">
        <Check size={24} strokeWidth={1.25} />
      </span>
      <h2 id="reservation-title" ref={heading} tabIndex={-1} className="type-statement mt-8 outline-none">
        Your table is <em className="italic text-gold-300">waiting.</em>
      </h2>
      <p className="mt-6 max-w-md text-body-lg text-ivory-100/80">
        {emailed
          ? `Thank you, ${reservation.name}. We have sent the details to ${reservation.email}.`
          : `Thank you, ${reservation.name}. Please keep your reference: we haven't sent an email, and you'll need it to change or cancel.`}
      </p>

      <dl className="mt-10 max-w-xl border-t border-ivory-100/15">
        {[
          ["Reference", reservation.reference],
          ["Table", `${reservation.tableId.slice(1)}${table ? `, ${AREAS[table.area].name}` : ""}`],
          ["Date", formatDate(reservation.date)],
          ["Time", reservation.time],
          ["Guests", String(reservation.guests)],
        ].map(([label, value]) => (
          <div key={label} className="flex items-baseline justify-between gap-6 border-b border-ivory-100/15 py-4">
            <dt className="eyebrow">{label}</dt>
            <dd className={label === "Reference" ? "select-all font-ui text-body-lg tracking-[0.12em] text-gold-300" : "text-right text-body-lg"}>{value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-10 flex flex-wrap items-center gap-6">
        <button type="button" className="btn-maison" onClick={onClose}>
          Done
        </button>
        <a href="/reserve/manage" className="py-3 text-label uppercase tracking-[var(--text-label--letter-spacing)] underline decoration-gold-300 underline-offset-8">
          Change or cancel
        </a>
      </div>
    </div>
  );
}
