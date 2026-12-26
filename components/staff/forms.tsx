"use client";

import { startTransition, useActionState, useEffect, useRef, type ReactNode } from "react";
import type { Outcome } from "@/app/staff/actions";

export type Action = (state: Outcome, form: FormData) => Promise<Outcome>;

export function Message({ outcome }: { outcome: Outcome }) {
  return (
    <p role={outcome?.error ? "alert" : "status"} className={`text-body empty:hidden ${outcome?.error ? "text-[#f0b5ad]" : "text-[var(--status-available)]"}`}>
      {outcome?.error ?? outcome?.done}
    </p>
  );
}

type ActionFormProps = {
  action: Action;
  hidden?: Record<string, string>;
  submit: string;
  busy?: string;
  className?: string;
  /** Clears the fields after success, for forms used again and again. */
  reset?: boolean;
  primary?: boolean;
  children?: ReactNode;
};

/** Any form: disables its button while saving, and shows what the server answered. */
export function ActionForm({ action, hidden = {}, submit, busy = "Saving…", className = "grid gap-5", reset, primary = true, children }: ActionFormProps) {
  const [outcome, run, pending] = useActionState(action, null);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (reset && outcome && !outcome.error) form.current?.reset();
  }, [outcome, reset]);
  return (
    <form
      ref={form}
      className={className}
      // Not `action={run}`: React would empty the fields even when the server refuses.
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget, (event.nativeEvent as SubmitEvent).submitter);
        startAction(run, data);
      }}
    >
      {Object.entries(hidden).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      {children}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <button type="submit" className={primary ? "staff-button" : "area-chip"} disabled={pending}>
          {pending ? busy : submit}
        </button>
        <Message outcome={outcome} />
      </div>
    </form>
  );
}

const startAction = (run: (data: FormData) => void, data: FormData) => startTransition(() => run(data));

type ActionButtonProps = { action: Action; hidden: Record<string, string>; label: string; name?: string; primary?: boolean; confirm?: string; disabled?: boolean; pressed?: boolean };

/** A single button that does one thing. `confirm` asks first, for anything that is hard to undo. */
export function ActionButton({ action, hidden, label, name, primary, confirm, disabled, pressed }: ActionButtonProps) {
  const [outcome, run, pending] = useActionState(action, null);
  return (
    <form
      className="inline-grid gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (confirm && !window.confirm(confirm)) return;
        startAction(run, new FormData(event.currentTarget));
      }}
    >
      {Object.entries(hidden).map(([key, value]) => (
        <input key={key} type="hidden" name={key} value={value} />
      ))}
      <button type="submit" className={primary ? "staff-button" : "area-chip justify-center"} disabled={pending || disabled} aria-label={name} aria-pressed={pressed}>
        {pending ? "…" : label}
      </button>
      {outcome?.error && <Message outcome={outcome} />}
    </form>
  );
}

export function Field({ label, hint, children, className = "" }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={`grid content-start gap-2 ${className}`}>
      <span className="text-sm text-ivory-100/70">{label}</span>
      {children}
      {hint && <span className="text-sm text-ivory-100/60">{hint}</span>}
    </label>
  );
}
