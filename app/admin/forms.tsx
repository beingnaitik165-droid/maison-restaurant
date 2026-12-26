"use client";

import { useRef, useState } from "react";
import { DishPhoto } from "@/components/menu/DishPhoto";
import { ActionButton, ActionForm, Field } from "@/components/staff/forms";
import { ALLERGENS, DIETS, type Diet, type Dish } from "@/lib/menu/types";
import { saveDish, setDishPhoto } from "./actions";

type Row = { key: number; kind: "size" | "extra"; name: string; price: string };

export function DishForm({ dish, categoryId, categories }: { dish?: Dish; categoryId?: string; categories: { id: string; name: string }[] }) {
  const [rows, setRows] = useState<Row[]>(() => (dish?.options ?? []).map((option, index) => ({ key: index, kind: option.kind, name: option.name, price: String(option.price / 100) })));
  const nextKey = useRef(rows.length);
  const addRow = (kind: Row["kind"]) => setRows((current) => [...current, { key: nextKey.current++, kind, name: "", price: "" }]);

  return (
    <ActionForm action={saveDish} hidden={dish ? { id: dish.id } : {}} submit={dish ? "Save changes" : "Add dish"} className="grid max-w-2xl gap-7">
      <Field label="Name"><input name="name" defaultValue={dish?.name} required minLength={2} maxLength={80} className="staff-input" /></Field>
      <Field label="Description"><textarea name="description" defaultValue={dish?.description} maxLength={300} rows={3} className="staff-input" /></Field>
      <div className="grid gap-5 sm:grid-cols-3">
        <Field label="Category">
          <select name="category" defaultValue={categoryId} required className="staff-input">{categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
        </Field>
        <Field label="Price in rupees"><input name="price" inputMode="decimal" defaultValue={dish && dish.price / 100} required className="staff-input" /></Field>
        <Field label="Type">
          <select name="diet" defaultValue={dish?.diet ?? "veg"} className="staff-input">{(Object.keys(DIETS) as Diet[]).map((diet) => <option key={diet} value={diet}>{DIETS[diet]}</option>)}</select>
        </Field>
      </div>

      <fieldset>
        <legend className="mb-3 text-sm text-ivory-100/70">Allergens</legend>
        <div className="flex flex-wrap gap-2">
          {ALLERGENS.map((name) => (
            <label key={name} className="area-chip cursor-pointer has-checked:border-gold-300 has-checked:bg-gold-300 has-checked:text-ink-900 has-focus-visible:outline">
              <input type="checkbox" name="allergens" value={name} defaultChecked={dish?.allergens.includes(name)} className="sr-only" />{name}
            </label>
          ))}
        </div>
        <Check name="allergensChecked" checked={dish?.allergensChecked} label="The kitchen has checked this list against the real recipe" />
      </fieldset>

      <fieldset className="grid gap-3">
        <legend className="mb-3 text-sm text-ivory-100/70">Sizes and extras (optional). A size replaces the price above. An extra is added to it.</legend>
        {rows.map((row) => (
          <div key={row.key} className="grid grid-cols-[6.5rem_1fr_6rem_auto] gap-2">
            <select name="optionKind" defaultValue={row.kind} aria-label="Size or extra" className="staff-input"><option value="size">Size</option><option value="extra">Extra</option></select>
            <input name="optionName" defaultValue={row.name} placeholder="Name" aria-label="Option name" maxLength={60} className="staff-input" />
            <input name="optionPrice" defaultValue={row.price} placeholder="₹" aria-label="Option price in rupees" inputMode="decimal" className="staff-input" />
            <button type="button" className="area-chip" onClick={() => setRows((current) => current.filter((item) => item.key !== row.key))}>Remove</button>
          </div>
        ))}
        <div className="flex gap-2">
          <button type="button" className="area-chip" onClick={() => addRow("size")}>Add a size</button>
          <button type="button" className="area-chip" onClick={() => addRow("extra")}>Add an extra</button>
        </div>
      </fieldset>
      <Check name="available" checked={dish?.available ?? true} label="Available to order" />
    </ActionForm>
  );
}

export function Check({ name, checked, label }: { name: string; checked?: boolean; label: string }) {
  return (
    <label className="mt-3 flex min-h-11 items-center gap-3 text-body">
      <input type="checkbox" name={name} defaultChecked={checked} className="h-5 w-5 accent-[var(--color-gold-300)]" />
      {label}
    </label>
  );
}

const LONGEST = 1600;

/** Phone photos are often 10 MB. This makes a copy of at most 1600 pixels before sending it. */
async function shrink(file: File): Promise<File> {
  try {
    const picture = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, LONGEST / Math.max(picture.width, picture.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(picture.width * scale);
    canvas.height = Math.round(picture.height * scale);
    canvas.getContext("2d")!.drawImage(picture, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.88));
    return blob ? new File([blob], "dish.jpg", { type: "image/jpeg" }) : file;
  } catch {
    return file; // Not a picture this browser can open. The server decides.
  }
}

export function PhotoForm({ dish }: { dish: Dish }) {
  return (
    <section>
      <h2 className="staff-heading">Photo</h2>
      <DishPhoto dish={dish} sizes="352px" className="aspect-[4/3] w-full" />
      <div className="mt-5 grid gap-4">
        <ActionForm
          action={async (state, form) => {
            const file = form.get("photo");
            if (file instanceof File && file.size > 0) form.set("photo", await shrink(file));
            return setDishPhoto(state, form);
          }}
          hidden={{ id: dish.id }} submit={dish.imageUrl ? "Replace photo" : "Upload photo"} busy="Uploading…" reset
        >
          <Field label="Your own photo, or one you have a licence for">
            <input name="photo" type="file" accept="image/jpeg,image/png,image/webp,image/avif" required className="staff-input" />
          </Field>
        </ActionForm>
        {dish.imageUrl && <ActionButton action={setDishPhoto} hidden={{ id: dish.id, value: "remove" }} label="Remove photo" confirm="Remove this photo from the menu?" />}
      </div>
    </section>
  );
}
