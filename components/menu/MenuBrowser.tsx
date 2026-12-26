"use client";

import { useDeferredValue, useMemo, useRef, useState } from "react";
import { DIETS, searchMenu, type Dish, type MenuCategory } from "@/lib/menu/types";
import { rupees } from "@/lib/staff/format";
import { DietMark } from "./DietMark";
import { DishPhoto } from "./DishPhoto";

export function MenuBrowser({ menu }: { menu: MenuCategory[] }) {
  const [text, setText] = useState("");
  const [category, setCategory] = useState("");
  const [vegetarian, setVegetarian] = useState(false);
  const typed = useDeferredValue(text);
  const top = useRef<HTMLDivElement>(null);
  const chooseCategory = (slug: string) => {
    setCategory(slug);
    // The list gets shorter, so start it from its first dish.
    if (top.current && top.current.getBoundingClientRect().top < 0) top.current.scrollIntoView();
  };
  const found = useMemo(() => searchMenu(menu, { text: typed, category, vegetarian }), [menu, typed, category, vegetarian]);
  const count = found.reduce((sum, group) => sum + group.items.length, 0);

  return (
    <>
      <div ref={top} className="scroll-mt-20 md:scroll-mt-24" />
      <search className="sticky top-20 z-30 -mx-[var(--spacing-gutter)] block border-y border-ivory-100/12 bg-ink-900/92 px-[var(--spacing-gutter)] py-4 backdrop-blur-xl md:top-24">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
          <div className="flex items-center gap-3 lg:w-96">
            <input type="search" value={text} onChange={(event) => setText(event.target.value)} placeholder="Search dishes" aria-label="Search dishes" className="field-input !py-2" />
            <button type="button" className="area-chip gap-2" aria-pressed={vegetarian} onClick={() => setVegetarian(!vegetarian)}>Vegetarian</button>
          </div>
          <div role="group" aria-label="Categories" className="-mx-[var(--spacing-gutter)] flex gap-2 overflow-x-auto px-[var(--spacing-gutter)] [scrollbar-width:none] lg:mx-0 lg:px-0">
            {[{ slug: "", name: "Everything" }, ...menu].map((group) => (
              <button key={group.slug} type="button" className="area-chip" aria-pressed={category === group.slug} onClick={() => chooseCategory(group.slug)}>{group.name}</button>
            ))}
          </div>
        </div>
      </search>

      <p role="status" className="sr-only">{count} dishes shown</p>
      {count === 0 && (
        <div className="py-24">
          <p className="type-h2">Nothing matches.</p>
          <button type="button" className="mt-6 underline decoration-gold-300 underline-offset-4" onClick={() => { setText(""); setCategory(""); setVegetarian(false); }}>Show the whole menu</button>
        </div>
      )}

      {found.map((group) => (
        <section key={group.id} aria-labelledby={`menu-${group.slug}`} className="pt-20 lg:pt-28">
          <h2 id={`menu-${group.slug}`} className="type-statement mb-10 lg:mb-14">{group.name}</h2>
          <ul className="grid grid-cols-1 gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 lg:gap-y-16 2xl:grid-cols-4">
            {group.items.map((dish) => <DishCard key={dish.id} dish={dish} />)}
          </ul>
        </section>
      ))}

      <p className="mt-24 max-w-3xl border-t border-ivory-100/20 pt-8 text-body text-ivory-100/75">
        Allergens marked &ldquo;typically&rdquo; are what the dish usually contains and haven&rsquo;t been confirmed by our kitchen yet. Always ask before you order if you have an allergy.
        Photographs show the style of a dish and may differ from your plate.
      </p>
    </>
  );
}

function DishCard({ dish }: { dish: Dish }) {
  const sizes = dish.options.filter((option) => option.kind === "size");
  const extras = dish.options.filter((option) => option.kind === "extra");
  return (
    <li className="photo-hover flex flex-col" data-available={dish.available}>
      <div className="relative">
        <DishPhoto dish={dish} sizes="(min-width: 1536px) 22vw, (min-width: 1024px) 29vw, (min-width: 640px) 44vw, 88vw" className={`aspect-[4/3] w-full ${dish.available ? "" : "opacity-45"}`} />
        {!dish.available && <span className="absolute left-4 top-4 bg-ink-900 px-3 py-1.5 text-sm">Sold out today</span>}
      </div>
      <div className="mt-5 flex items-baseline justify-between gap-5">
        <h3 className="font-display text-[1.75rem] leading-[1.1]">{dish.name}</h3>
        <p className="shrink-0 text-body-lg text-gold-300">{sizes.length > 0 && <span className="text-sm">from </span>}{rupees(sizes.length > 0 ? Math.min(...sizes.map((size) => size.price)) : dish.price)}</p>
      </div>
      <p className="mt-2 text-body text-ivory-100/80">{dish.description}</p>
      {sizes.length > 0 && <p className="mt-2 text-sm text-ivory-100/75">{sizes.map((size) => `${size.name} ${rupees(size.price)}`).join(", ")}</p>}
      {extras.length > 0 && <p className="mt-1 text-sm text-ivory-100/75">Add {extras.map((extra) => `${extra.name} ${rupees(extra.price)}`).join(", ")}</p>}
      <p className="mt-3 flex items-start gap-2.5 text-sm text-ivory-100/65">
        <span className="pt-0.5"><DietMark diet={dish.diet} /></span>
        <span>
          {DIETS[dish.diet]}
          {dish.allergens.length > 0 && `. ${dish.allergensChecked ? "Contains" : "Typically contains"} ${dish.allergens.join(", ").toLowerCase()}`}
        </span>
      </p>
    </li>
  );
}
