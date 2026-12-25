"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { useGSAP } from "@gsap/react";
import { Magnetic } from "@/components/motion/Magnetic";
import { Parallax } from "@/components/motion/Parallax";
import { RevealText } from "@/components/motion/RevealText";
import { PhotoFrame } from "@/components/site/PhotoFrame";
import { gsap, media } from "@/lib/gsap";
import { photos } from "@/lib/photos";

const TIMES = ["17:30", "18:00", "18:30", "19:00", "19:30", "20:00", "20:30", "21:00"];
const GUESTS = Array.from({ length: 8 }, (_, index) => `${index + 1}`);

/*
 * Reservation: dark surface with champagne gold.
 * This is a demonstration form. It does not send a request, and no table is held.
 * It must be connected to a booking system before any reservation is confirmed.
 */
export function Reservation() {
  const [submitted, setSubmitted] = useState(false);
  const formId = useId();
  const section = useRef<HTMLElement>(null);

  // The champagne light follows the mouse, slowly.
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(media.pointer, () => {
        const element = section.current;
        if (!element) return;
        const x = gsap.quickTo(".reserve-glow", "x", { duration: 2, ease: "power3.out" });
        const y = gsap.quickTo(".reserve-glow", "y", { duration: 2, ease: "power3.out" });
        const onMove = (event: PointerEvent) => {
          const box = element.getBoundingClientRect();
          x(event.clientX - box.left - box.width * 0.75);
          y(event.clientY - box.top - box.height * 0.3);
        };
        element.addEventListener("pointermove", onMove);
        return () => element.removeEventListener("pointermove", onMove);
      });
    },
    { scope: section },
  );

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
  }

  return (
    <section
      id="reserve"
      ref={section}
      data-tone="dark"
      aria-labelledby="reserve-title"
      className="surface-ink relative overflow-hidden lg:grid lg:min-h-svh lg:grid-cols-12"
    >
      <div aria-hidden="true" className="reserve-glow pointer-events-none absolute max-lg:hidden" />

      <div className="relative h-[72svh] lg:col-span-5 lg:h-auto">
        <Parallax className="absolute inset-0">
          <PhotoFrame photo={photos.linen} sizes="(min-width: 1024px) 44vw, 100vw" className="h-full w-full" />
        </Parallax>
        <div aria-hidden="true" className="reserve-shade absolute inset-0" />
      </div>

      <div className="relative z-10 -mt-[22svh] px-[var(--spacing-gutter)] pb-[var(--spacing-section)] lg:col-span-7 lg:mt-0 lg:py-[clamp(7rem,16svh,11rem)] lg:pl-0">
        {/* The heading starts on the photograph and crosses into the dark. */}
        <div className="lg:-ml-[9vw]">
          <p className="eyebrow">05 — Reservations</p>
          <RevealText id="reserve-title" className="type-colossal mt-6">
            Reserve a <em className="italic text-gold-300">table</em>
          </RevealText>
        </div>

        <div className="mt-12 lg:mt-16 lg:pl-[5vw]">
          <div className="grid gap-8 sm:grid-cols-2">
            <p className="max-w-md text-body-lg text-ivory-100/80">
              Choose an evening and tell us a little about your party. We will look after the rest.
            </p>
            <p className="max-w-md border-l border-gold-300/60 pl-5 text-body text-ivory-100/70">
              Demonstration form. Submitting does not send a booking and does not hold a table. Reservations
              are confirmed only once a booking system is connected.
            </p>
          </div>
          <form id={formId} onSubmit={handleSubmit} className="mt-14 grid gap-x-8 gap-y-10 sm:grid-cols-2">
            <Field id={`${formId}-date`} label="Date">
              <input id={`${formId}-date`} name="date" type="date" required className="field-input" style={{ colorScheme: "dark" }} />
            </Field>

            <Field id={`${formId}-time`} label="Time">
              <select id={`${formId}-time`} name="time" required defaultValue="19:30" className="field-input">
                {TIMES.map((time) => (
                  <option key={time} value={time} className="bg-ink-900">
                    {time}
                  </option>
                ))}
              </select>
            </Field>

            <Field id={`${formId}-guests`} label="Guests">
              <select id={`${formId}-guests`} name="guests" required defaultValue="2" className="field-input">
                {GUESTS.map((guest) => (
                  <option key={guest} value={guest} className="bg-ink-900">
                    {guest}
                  </option>
                ))}
              </select>
            </Field>

            <Field id={`${formId}-name`} label="Name">
              <input id={`${formId}-name`} name="name" type="text" autoComplete="name" required className="field-input" />
            </Field>

            <Field id={`${formId}-email`} label="Email">
              <input id={`${formId}-email`} name="email" type="email" autoComplete="email" required className="field-input" />
            </Field>

            <Field id={`${formId}-phone`} label="Phone">
              <input id={`${formId}-phone`} name="phone" type="tel" autoComplete="tel" className="field-input" />
            </Field>

            <div className="sm:col-span-2 flex flex-col gap-6">
              <Magnetic className="w-full sm:w-auto sm:self-start">
                <button type="submit" className="btn-maison w-full sm:w-auto">
                  Request a Table
                </button>
              </Magnetic>
              <p role="status" aria-live="polite" className="min-h-[1.5em] text-body text-gold-300">
                {submitted && (
                  <span className="status-in block">
                    Demonstration only. Your request has not been sent and no table is reserved.
                  </span>
                )}
              </p>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}

function Field({
  id,
  label,
  className,
  children,
}: {
  id: string;
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`flex flex-col gap-3 ${className ?? ""}`}>
      <label htmlFor={id} className="eyebrow">
        {label}
      </label>
      {children}
    </div>
  );
}
