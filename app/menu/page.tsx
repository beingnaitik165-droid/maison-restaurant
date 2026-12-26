import type { Metadata } from "next";
import { Suspense } from "react";
import { MenuBrowser } from "@/components/menu/MenuBrowser";
import { RevealText } from "@/components/motion/RevealText";
import { SiteFooter } from "@/components/site/SiteFooter";
import { getPublicMenu } from "@/lib/server/menu";

export const metadata: Metadata = {
  title: "The menu — MAISON",
  description: "Every dish and drink at MAISON, with prices, photographs and allergens.",
};

export default function MenuPage() {
  return (
    <main id="main">
      <section data-tone="dark" className="surface-ink px-[var(--spacing-gutter)] pb-[var(--spacing-section)] pt-36 lg:pt-48">
        <div className="mx-auto max-w-[var(--container-maison)]">
          <div className="mb-14 flex flex-col gap-8 lg:mb-20 lg:flex-row lg:items-end lg:justify-between">
            <RevealText as="h1" className="type-colossal">
              The <em className="italic text-gold-300">menu</em>
            </RevealText>
            <p className="max-w-sm text-body-lg text-ivory-100/80">Prices are in rupees, before GST. Please tell us about any allergy before you order.</p>
          </div>
          <Suspense fallback={<p className="min-h-[60svh] text-body-lg text-ivory-100/70">Bringing the menu…</p>}>
            <Dishes />
          </Suspense>
        </div>
      </section>
      <SiteFooter />
    </main>
  );
}

async function Dishes() {
  const menu = await getPublicMenu();
  if (!menu) return <p role="alert" className="min-h-[60svh] text-body-lg">We can&rsquo;t show the menu right now. Please try again in a minute.</p>;
  return <MenuBrowser menu={menu} />;
}
