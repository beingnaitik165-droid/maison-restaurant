"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CinematicPhoto } from "@/components/motion/CinematicPhoto";
import { RevealText } from "@/components/motion/RevealText";
import { PhotoFrame } from "@/components/site/PhotoFrame";
import { photos } from "@/lib/photos";

/* Sample dishes, each named after its photograph. Replace with the restaurant's own menu. */
const DISHES = [
  { name: "Beef, Bitter Leaves, Jus", note: "Seared rare, finished at the table", photo: photos.beef },
  { name: "Salmon, Greens, Soy", note: "Crisp skin, wilted leaves, a warm dressing", photo: photos.salmon },
  { name: "Vegetable Terrine, Herbs", note: "Pressed in layers, served in its own broth", photo: photos.terrine },
  { name: "Mackerel, Tomato, Basil", note: "Lightly cured, dressed as it lands", photo: photos.mackerel },
  { name: "Strawberry, Rose, Crumble", note: "Ripe berries, petals, berry ice cream", photo: photos.dessert },
];

/**
 * Signature menu.
 * Desktop: the left half of the screen holds still and its photograph changes to match the
 * dish being read on the right. Phones and tablets: every dish has its own large photograph.
 */
export function Menu() {
  const list = useRef<HTMLOListElement>(null);
  const [active, setActive] = useState(0);

  // The dish crossing the middle of the screen is the active one.
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.find((item) => item.isIntersecting);
        if (entry) setActive(Number((entry.target as HTMLElement).dataset.index));
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    list.current?.querySelectorAll("[data-index]").forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, []);

  return (
    <section id="menu" data-tone="dark" className="surface-wine relative lg:grid lg:grid-cols-2">
      <div className="hidden lg:block">
        <div aria-hidden="true" className="sticky top-0 h-svh overflow-hidden">
          {DISHES.map((dish, index) => (
            <div key={dish.name} className="dish-layer absolute inset-0" data-shown={index <= active}>
              <PhotoFrame photo={dish.photo} sizes="50vw" className="h-full w-full" />
            </div>
          ))}
          <div className="dish-shade absolute inset-0" />
          <p className="absolute bottom-10 left-[var(--spacing-gutter)] flex items-center gap-5 font-ui text-label tracking-[var(--text-label--letter-spacing)]">
            <span className="text-gold-300">{String(active + 1).padStart(2, "0")}</span>
            <span className="relative h-px w-28 bg-ivory-100/30">
              <span
                className="absolute inset-0 origin-left bg-gold-300 transition-transform duration-[var(--duration-reveal)] ease-maison"
                style={{ transform: `scaleX(${(active + 1) / DISHES.length})` }}
              />
            </span>
            <span className="text-ivory-100/80">{String(DISHES.length).padStart(2, "0")}</span>
          </p>
        </div>
      </div>

      <div className="px-[var(--spacing-gutter)] py-[var(--spacing-section)] lg:py-0 lg:pl-[5vw]">
        <div className="lg:flex lg:min-h-[86svh] lg:flex-col lg:justify-end lg:pb-[8svh]">
          <p className="eyebrow">02 — Signature Menu</p>
          <RevealText className="type-statement mt-6">Seasonal courses, composed to be shared.</RevealText>
        </div>

        <ol ref={list} className="mt-16 space-y-20 lg:mt-0 lg:space-y-0">
          {DISHES.map((dish, index) => (
            <li
              key={dish.name}
              data-index={index}
              data-active={index === active}
              className="dish-item lg:flex lg:min-h-[58svh] lg:flex-col lg:justify-center"
            >
              <CinematicPhoto
                photo={dish.photo}
                sizes="(min-width: 1024px) 1px, 90vw"
                className={`mb-8 aspect-[4/5] lg:hidden ${index % 2 ? "-mr-[var(--spacing-gutter)]" : "-ml-[var(--spacing-gutter)]"}`}
              />
              <span className="font-ui text-label tracking-[var(--text-label--letter-spacing)] text-gold-300">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3 className="type-statement mt-4">{dish.name}</h3>
              <p className="mt-5 text-body-lg text-ivory-100/80">{dish.note}</p>
            </li>
          ))}
        </ol>

        <p className="mt-16 max-w-md border-t border-ivory-100/20 pt-8 text-body text-ivory-100/80 lg:mb-[16svh] lg:mt-0">
          The menu changes with the season. Please tell us about any allergies when you reserve.
          <Link href="/menu" className="btn-maison mt-8 flex w-fit">
            See the full menu
          </Link>
        </p>
      </div>
    </section>
  );
}
