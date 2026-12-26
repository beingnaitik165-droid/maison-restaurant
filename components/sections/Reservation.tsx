"use client";

import { useId, useRef } from "react";
import Link from "next/link";
import { useGSAP } from "@gsap/react";
import { Magnetic } from "@/components/motion/Magnetic";
import { Parallax } from "@/components/motion/Parallax";
import { RevealText } from "@/components/motion/RevealText";
import { PhotoFrame } from "@/components/site/PhotoFrame";
import { gsap, media } from "@/lib/gsap";
import { photos } from "@/lib/photos";
import { MAX_GUESTS, SLOTS } from "@/lib/reservations/config";

/**
 * The invitation on the home page. It only asks when and how many, then opens the floor plan
 * at /reserve, where the table is chosen and the reservation is really saved.
 */
export function Reservation() {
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
          <p className="max-w-lg text-body-lg text-ivory-100/80">
            Choose an evening, then walk through the room and pick the exact table you would like.
          </p>

          <form id={formId} action="/reserve#plan" method="get" className="mt-12 grid gap-x-8 gap-y-10 sm:grid-cols-3">
            <Field id={`${formId}-date`} label="Date">
              <input id={`${formId}-date`} name="date" type="date" required className="field-input" style={{ colorScheme: "dark" }} />
            </Field>
            <Field id={`${formId}-time`} label="Time">
              <select id={`${formId}-time`} name="time" required defaultValue="19:30" className="field-input">
                {SLOTS.map((time) => (
                  <option key={time} value={time} className="bg-ink-900">
                    {time}
                  </option>
                ))}
              </select>
            </Field>
            <Field id={`${formId}-guests`} label="Guests">
              <select id={`${formId}-guests`} name="guests" required defaultValue="2" className="field-input">
                {Array.from({ length: MAX_GUESTS }, (_, index) => (
                  <option key={index} value={index + 1} className="bg-ink-900">
                    {index + 1}
                  </option>
                ))}
              </select>
            </Field>

            <div className="mt-2 flex flex-wrap items-center gap-x-8 gap-y-5 sm:col-span-3">
              <Magnetic>
                <button type="submit" className="btn-maison">
                  Choose your table
                </button>
              </Magnetic>
              <Link href="/reserve/manage" className="py-3 text-body underline decoration-gold-300 underline-offset-8">
                Change or cancel a reservation
              </Link>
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
