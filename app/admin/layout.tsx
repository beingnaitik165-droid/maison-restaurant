import type { Metadata } from "next";
import { Suspense } from "react";
import { StaffShell } from "@/components/staff/StaffShell";

export const metadata: Metadata = { title: "MAISON staff", robots: { index: false, follow: false } };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<main id="main" className="surface-ink grid min-h-svh place-content-center text-body text-ivory-100/70">Opening…</main>}>
      <StaffShell>{children}</StaffShell>
    </Suspense>
  );
}
