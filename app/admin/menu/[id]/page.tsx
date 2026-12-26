import Link from "next/link";
import { NotForYou, PageHead, Problem } from "@/components/staff/StaffShell";
import type { MenuCategory } from "@/lib/menu/types";
import { allowed, asStaff } from "@/lib/server/staff";
import { DishForm, PhotoForm } from "../../forms";
import { ActionButton } from "@/components/staff/forms";
import { deleteDish } from "../../actions";

/** Private and always current, so there is nothing to prepare in advance. */
export const instant = false;

export default async function DishPage({ params }: PageProps<"/admin/menu/[id]">) {
  const { id } = await params;
  if (!(await allowed("manage"))) return <NotForYou />;
  const menu = await asStaff<MenuCategory[]>("menu_json");
  if (!menu.ok) return <Problem message={menu.message} />;
  const group = menu.data.find((item) => item.items.some((dish) => dish.id === id));
  const dish = group?.items.find((item) => item.id === id);
  if (id !== "new" && !dish) return <Problem message="This dish no longer exists." />;
  const categories = menu.data.map(({ id, name }) => ({ id, name }));

  return (
    <>
      <PageHead title={dish?.name ?? "New dish"} note={group?.name}>
        <Link href="/admin/menu" className="area-chip">Back to the menu</Link>
      </PageHead>
      <div className="grid gap-14 xl:grid-cols-[1fr_22rem]">
        <DishForm dish={dish} categoryId={group?.id} categories={categories} />
        {dish ? (
          <div className="grid content-start gap-10">
            <PhotoForm dish={dish} />
            <ActionButton action={deleteDish} hidden={{ id: dish.id }} label="Delete this dish" confirm={`Delete ${dish.name}? It leaves the menu. Old bills and reports keep it.`} />
          </div>
        ) : (
          <p className="text-body text-ivory-100/70">Save the dish first, then add its photo.</p>
        )}
      </div>
    </>
  );
}
