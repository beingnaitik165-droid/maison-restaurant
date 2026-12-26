import type { Metadata } from "next";
import Link from "next/link";
import { RevealText } from "@/components/motion/RevealText";
import { ReserveExperience } from "@/components/reserve/ReserveExperience";
import { Threshold } from "@/components/reserve/Threshold";
import { SiteFooter } from "@/components/site/SiteFooter";

export const metadata: Metadata = {
  title: "Choose your table — MAISON",
  description: "Explore the MAISON floor plan, see which tables are free, and reserve the one you like.",
};

export default function ReservePage() {
  return (
    <main id="main">
      <Threshold />
      <section id="plan" data-tone="dark" aria-label="Floor plan and reservations" className="surface-ink relative pt-32 lg:pt-40">
        <div className="mx-auto mb-14 flex max-w-[var(--container-maison)] flex-col gap-8 px-[var(--spacing-gutter)] lg:mb-16 lg:flex-row lg:items-end lg:justify-between">
          <RevealText className="type-colossal max-w-[11ch]">
            Where would you <em className="italic text-gold-300">like to sit?</em>
          </RevealText>
          <p className="max-w-sm text-body-lg text-ivory-100/80">
            Tell us when you&rsquo;re coming, then walk around the room. Already booked?{" "}
            <Link href="/reserve/manage" className="underline decoration-gold-300 underline-offset-4">
              Change or cancel
            </Link>
          </p>
        </div>
        <ReserveExperience />
      </section>
      <SiteFooter />
    </main>
  );
}
