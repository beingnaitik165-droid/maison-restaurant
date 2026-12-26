"use client";

import { useActionState } from "react";
import { setReservationStatus, setTableActive, signIn } from "./actions";

export function SignInForm() {
  const [error, action, pending] = useActionState(signIn, null);
  return (
    <form action={action} className="grid max-w-md gap-10">
      <label className="flex flex-col gap-2">
        <span className="eyebrow">Email</span>
        <input name="email" type="email" autoComplete="username" required className="field-input" />
      </label>
      <label className="flex flex-col gap-2">
        <span className="eyebrow">Password</span>
        <input name="password" type="password" autoComplete="current-password" required className="field-input" />
      </label>
      <button type="submit" className="btn-maison justify-self-start" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
      <p role="alert" className="min-h-[1.6em] text-[#f0b5ad]">
        {error}
      </p>
    </form>
  );
}

const NEXT_STEPS: Record<string, [string, string][]> = {
  confirmed: [["seated", "Seat"], ["no_show", "No-show"], ["cancelled", "Cancel"]],
  seated: [["completed", "Finish"], ["confirmed", "Undo"]],
  completed: [["seated", "Undo"]],
  no_show: [["confirmed", "Undo"]],
  cancelled: [["confirmed", "Restore"]],
};

export function StatusButtons({ id, status, who }: { id: string; status: string; who: string }) {
  const [error, action, pending] = useActionState(setReservationStatus, null);
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <div className="flex flex-wrap gap-2">
        {NEXT_STEPS[status]?.map(([value, label]) => (
          <button key={value} name="status" value={value} className="area-chip" disabled={pending} aria-label={`${label}: ${who}`}>
            {label}
          </button>
        ))}
      </div>
      {error && <p role="alert" className="mt-2 text-[#f0b5ad]">{error}</p>}
    </form>
  );
}

export function TableToggle({ id, active }: { id: string; active: boolean }) {
  const [error, action, pending] = useActionState(setTableActive, null);
  return (
    <form action={action}>
      <input type="hidden" name="table" value={id} />
      <button name="active" value={String(!active)} className="area-chip" aria-pressed={active} disabled={pending} aria-label={`Table ${id}: ${active ? "in service, take out" : "out of service, bring back"}`}>
        {id}
      </button>
      {error && <p role="alert" className="mt-2 text-[#f0b5ad]">{error}</p>}
    </form>
  );
}
