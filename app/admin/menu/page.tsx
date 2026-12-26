import Link from "next/link";
import { DietMark } from "@/components/menu/DietMark";
import { DishPhoto } from "@/components/menu/DishPhoto";
import { ActionButton, ActionForm, Field } from "@/components/staff/forms";
import { NotForYou, PageHead, Problem } from "@/components/staff/StaffShell";
import type { MenuCategory } from "@/lib/menu/types";
import { plural, rupees } from "@/lib/staff/format";
import { allowed, asStaff } from "@/lib/server/staff";
import { deleteCategory, saveCategory, setDishAvailable } from "../actions";

export default async function MenuAdminPage() {
  if (!(await allowed("manage"))) return <NotForYou />;
  const menu = await asStaff<MenuCategory[]>("menu_json");
  if (!menu.ok) return <Problem message={menu.message} />;
  const dishes = menu.data.flatMap((group) => group.items);
  const unchecked = dishes.filter((dish) => !dish.allergensChecked).length;

  return (
    <>
      <PageHead title="Menu" note={`${plural(dishes.length, "dish", "dishes")}, ${dishes.filter((dish) => !dish.available).length} sold out`}>
        <Link href="/menu" className="area-chip">See the public menu</Link>
        <Link href="/admin/menu/new" className="staff-button">Add a dish</Link>
      </PageHead>
      {unchecked > 0 && (
        <p className="mb-10 max-w-3xl border-l-2 border-gold-300 pl-4 text-body">
          {plural(unchecked, "dish has", "dishes have")} allergens that nobody has confirmed. Open each dish, check the list with the kitchen, and tick the box. Until then the public menu asks guests to check with staff.
        </p>
      )}

      {menu.data.map((group) => (
        <section key={group.id} className="mb-12">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <h2 className="staff-heading">{group.name}</h2>
            <details className="staff-details">
              <summary>Edit category</summary>
              <div className="flex flex-wrap items-end gap-3 py-3">
                <CategoryForm id={group.id} name={group.name} position={group.position} />
                {group.items.length === 0 && <ActionButton action={deleteCategory} hidden={{ id: group.id }} label="Delete" name={`Delete ${group.name}`} confirm={`Delete the category ${group.name}?`} />}
              </div>
            </details>
          </div>
          <ul className="staff-list">
            {group.items.map((dish) => (
              <li key={dish.id} className="grid grid-cols-[3.5rem_1fr_auto] items-center gap-4">
                <DishPhoto dish={dish} sizes="56px" className="h-14 w-14" small />
                <Link href={`/admin/menu/${dish.id}`} className="hover:text-gold-300">
                  <span className="flex items-center gap-2.5"><DietMark diet={dish.diet} /> {dish.name}</span>
                  <span className="text-sm text-ivory-100/70">{rupees(dish.price)}{dish.options.length > 0 && `, ${plural(dish.options.length, "option")}`}{!dish.available && " · sold out"}</span>
                </Link>
                <ActionButton action={setDishAvailable} hidden={{ id: dish.id, value: dish.available ? "off" : "on" }} label={dish.available ? "Mark sold out" : "Back on"} name={`${dish.available ? "Mark sold out" : "Put back on"}: ${dish.name}`} pressed={!dish.available} />
              </li>
            ))}
            {group.items.length === 0 && <li className="text-ivory-100/70">No dishes yet.</li>}
          </ul>
        </section>
      ))}

      <section>
        <h2 className="staff-heading">Add a category</h2>
        <CategoryForm position={menu.data.length + 1} />
      </section>
    </>
  );
}

function CategoryForm({ id, name, position }: { id?: string; name?: string; position: number }) {
  return (
    <ActionForm action={saveCategory} hidden={id ? { id } : {}} submit="Save" primary={false} reset={!id} className="flex flex-wrap items-end gap-3">
      <Field label="Name"><input name="name" defaultValue={name} required minLength={2} maxLength={60} className="staff-input" /></Field>
      <Field label="Order on the menu"><input name="position" type="number" min={0} max={99} defaultValue={position} className="staff-input max-w-36" /></Field>
    </ActionForm>
  );
}
