import type { Metadata } from "next";
import { ManageReservation } from "@/components/reserve/ManageReservation";
import { SiteFooter } from "@/components/site/SiteFooter";

export const metadata: Metadata = {
  title: "Your reservation — MAISON",
  description: "Change or cancel a reservation at MAISON.",
};

export default function ManagePage() {
  return (
    <main id="main">
      <section data-tone="dark" className="surface-ink min-h-[80svh] px-[var(--spacing-gutter)] pb-32 pt-40 lg:pt-52">
        <div className="mx-auto grid max-w-[var(--container-maison)] gap-16 lg:grid-cols-2">
          <h1 className="type-colossal">
            Your <em className="italic text-gold-300">reservation</em>
          </h1>
          <ManageReservation />
        </div>
      </section>
      <SiteFooter />
    </main>
  );
}
