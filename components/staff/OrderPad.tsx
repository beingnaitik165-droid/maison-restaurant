"use client";

import { Minus, Plus } from "lucide-react";
import { useMemo, useRef, useState, useTransition } from "react";
import { sendOrder, type Outcome } from "@/app/staff/actions";
import { DietMark } from "@/components/menu/DietMark";
import { searchMenu, type Dish, type MenuCategory } from "@/lib/menu/types";
import { rupees } from "@/lib/staff/format";
import { Message } from "./forms";

type Line = { key: number; dish: Dish; sizeId?: string; extraIds: string[]; quantity: number; note: string };

const priceOf = ({ dish, sizeId, extraIds }: Pick<Line, "dish" | "sizeId" | "extraIds">) =>
  (dish.options.find((option) => option.id === sizeId)?.price ?? dish.price) +
  dish.options.filter((option) => extraIds.includes(option.id)).reduce((sum, option) => sum + option.price, 0);

/** The waiter's order screen. It uses the same menu as the public page. The database sets the final prices. */
export function OrderPad({ orderId, menu }: { orderId: string; menu: MenuCategory[] }) {
  const [text, setText] = useState("");
  const [category, setCategory] = useState("");
  const [vegetarian, setVegetarian] = useState(false);
  const [lines, setLines] = useState<Line[]>([]);
  const [choosing, setChoosing] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<Outcome>(null);
  const [sending, start] = useTransition();
  const nextKey = useRef(1);
  // Stays the same until the round is accepted, so sending again after a lost signal can't order twice.
  const requestKey = useRef<string | null>(null);

  const found = useMemo(() => searchMenu(menu, { text, category, vegetarian }), [menu, text, category, vegetarian]);
  const total = lines.reduce((sum, line) => sum + priceOf(line) * line.quantity, 0);

  const change = (update: (current: Line[]) => Line[]) => {
    requestKey.current = null;
    setOutcome(null);
    setLines(update);
  };
  const add = (dish: Dish, sizeId?: string, extraIds: string[] = []) => {
    setChoosing(null);
    change((current) => {
      const same = current.find((line) => line.dish.id === dish.id && line.sizeId === sizeId && line.extraIds.join() === extraIds.join() && !line.note);
      return same
        ? current.map((line) => (line === same ? { ...line, quantity: Math.min(50, line.quantity + 1) } : line))
        : [...current, { key: nextKey.current++, dish, sizeId, extraIds, quantity: 1, note: "" }];
    });
  };
  const setQuantity = (key: number, quantity: number) =>
    change((current) => (quantity < 1 ? current.filter((line) => line.key !== key) : current.map((line) => (line.key === key ? { ...line, quantity: Math.min(50, quantity) } : line))));

  const send = () =>
    start(async () => {
      requestKey.current ??= crypto.randomUUID();
      const sent = lines;
      let result: Outcome;
      try {
        result = await sendOrder(orderId, requestKey.current, sent.map(({ dish, sizeId, extraIds, quantity, note }) => ({ itemId: dish.id, sizeId, extraIds, quantity, note })));
      } catch {
        result = { error: "No connection. The order may not have arrived. Press send again: it can't be ordered twice." };
      }
      setOutcome(result);
      if (!result?.error) {
        requestKey.current = null;
        setLines([]);
      }
    });

  return (
    <>
      <section aria-label="Menu" className="min-w-0 xl:row-span-2">
        <div className="sticky top-0 z-20 -mx-5 bg-ink-900 px-5 pb-4 pt-1 lg:mx-0 lg:px-0">
          <div className="flex gap-3">
            <input type="search" value={text} onChange={(event) => setText(event.target.value)} placeholder="Find a dish" aria-label="Find a dish" className="staff-input" />
            <button type="button" className="area-chip" aria-pressed={vegetarian} onClick={() => setVegetarian(!vegetarian)}>Vegetarian</button>
          </div>
          <div role="group" aria-label="Categories" className="mt-3 flex gap-2 overflow-x-auto [scrollbar-width:none]">
            {[{ slug: "", name: "All" }, ...menu].map((group) => (
              <button key={group.slug} type="button" className="area-chip" aria-pressed={category === group.slug} onClick={() => setCategory(group.slug)}>{group.name}</button>
            ))}
          </div>
        </div>

        {found.length === 0 && <p className="py-6 text-body text-ivory-100/70">No dish matches.</p>}
        {found.map((group) => (
          <div key={group.id} className="mb-8">
            <h2 className="mb-2 font-ui text-sm text-ivory-100/65">{group.name}</h2>
            <ul className="staff-list">
              {group.items.map((dish) => (
                <li key={dish.id} className="!py-0">
                  <button
                    type="button"
                    disabled={!dish.available}
                    aria-expanded={dish.options.length > 0 ? choosing === dish.id : undefined}
                    onClick={() => (dish.options.length > 0 ? setChoosing(choosing === dish.id ? null : dish.id) : add(dish))}
                    className="grid min-h-13 w-full grid-cols-[1rem_1fr_auto_1.25rem] items-center gap-3 py-2 text-left hover:text-gold-300 disabled:opacity-45"
                  >
                    <DietMark diet={dish.diet} />
                    <span>{dish.name}{!dish.available && <span className="text-sm"> · sold out</span>}</span>
                    <span className="text-ivory-100/75">{rupees(dish.price)}</span>
                    <Plus size={18} strokeWidth={1.5} aria-hidden="true" className="text-gold-300" />
                  </button>
                  {choosing === dish.id && <Choices dish={dish} onAdd={(sizeId, extraIds) => add(dish, sizeId, extraIds)} />}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section aria-label="New round" className="staff-round border border-gold-300/50 bg-[#12100e] p-5 max-xl:order-first xl:sticky xl:top-6">
        <h2 className="staff-heading">New round</h2>
        {lines.length === 0 ? (
          <p className="text-body text-ivory-100/70">Choose dishes from the menu.</p>
        ) : (
          <ul className="staff-list max-h-[50svh] overflow-y-auto pr-1">
            {lines.map((line) => (
              <li key={line.key} className="grid gap-2">
                <div className="flex justify-between gap-3">
                  <span>
                    {line.dish.name}
                    <span className="block text-sm text-ivory-100/70">
                      {line.dish.options.filter((option) => option.id === line.sizeId || line.extraIds.includes(option.id)).map((option) => option.name).join(", ")}
                    </span>
                  </span>
                  <span>{rupees(priceOf(line) * line.quantity)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button type="button" className="step-button shrink-0 border border-ivory-100/20" aria-label={`One ${line.dish.name} fewer`} onClick={() => setQuantity(line.key, line.quantity - 1)}><Minus size={16} /></button>
                  <span className="w-7 text-center">{line.quantity}</span>
                  <button type="button" className="step-button shrink-0 border border-ivory-100/20" aria-label={`One ${line.dish.name} more`} onClick={() => setQuantity(line.key, line.quantity + 1)}><Plus size={16} /></button>
                  <input
                    value={line.note}
                    maxLength={200}
                    placeholder="Note for the kitchen"
                    aria-label={`Note for ${line.dish.name}`}
                    onChange={(event) => change((current) => current.map((item) => (item.key === line.key ? { ...item, note: event.target.value } : item)))}
                    className="staff-input"
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-5 grid gap-3">
          {lines.length > 0 && (
            <>
              <p className="flex justify-between text-body-lg"><span>Total before tax</span><span>{rupees(total)}</span></p>
              <button type="button" className="staff-button" disabled={sending} onClick={send}>{sending ? "Sending…" : "Send to the kitchen"}</button>
            </>
          )}
          <Message outcome={outcome} />
        </div>
      </section>
    </>
  );
}

function Choices({ dish, onAdd }: { dish: Dish; onAdd: (sizeId: string | undefined, extraIds: string[]) => void }) {
  const sizes = dish.options.filter((option) => option.kind === "size");
  const extras = dish.options.filter((option) => option.kind === "extra");
  const [sizeId, setSizeId] = useState<string | undefined>(sizes[0]?.id);
  const [extraIds, setExtraIds] = useState<string[]>([]);
  return (
    <div className="grid gap-4 pb-5 pl-7">
      {sizes.length > 0 && (
        <div role="group" aria-label={`Size of ${dish.name}`} className="flex flex-wrap gap-2">
          {sizes.map((option) => (
            <button key={option.id} type="button" className="area-chip" aria-pressed={sizeId === option.id} onClick={() => setSizeId(option.id)}>{option.name}, {rupees(option.price)}</button>
          ))}
        </div>
      )}
      {extras.length > 0 && (
        <div role="group" aria-label={`Extras for ${dish.name}`} className="flex flex-wrap gap-2">
          {extras.map((option) => (
            <button key={option.id} type="button" className="area-chip" aria-pressed={extraIds.includes(option.id)} onClick={() => setExtraIds((current) => (current.includes(option.id) ? current.filter((id) => id !== option.id) : [...current, option.id]))}>
              + {option.name}, {rupees(option.price)}
            </button>
          ))}
        </div>
      )}
      <button type="button" className="staff-button justify-self-start" onClick={() => onAdd(sizeId, extraIds)}>Add, {rupees(priceOf({ dish, sizeId, extraIds }))}</button>
    </div>
  );
}
