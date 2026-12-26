"use server";

import { randomBytes } from "node:crypto";
import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import type { Outcome } from "@/app/staff/actions";
import { toPaise } from "@/lib/staff/format";
import type { Role } from "@/lib/staff/roles";
import { MENU_TAG } from "@/lib/server/menu";
import { asStaff } from "@/lib/server/staff";
import { createAccount, deleteAccount, setAccountPassword, uploadMenuImage } from "@/lib/server/supabase";

/* As in app/staff/actions.ts, every change runs as the signed-in person and the database checks their role. */

const text = (form: FormData, name: string, max = 200) => String(form.get(name) ?? "").trim().slice(0, max);

async function run(name: string, args: Record<string, unknown>, done?: string, menu = false): Promise<Outcome> {
  const result = await asStaff(name, args);
  if (menu && result.ok) updateTag(MENU_TAG);
  else refresh();
  return result.ok ? { done } : { error: result.message };
}

/* ---------------------------------------------------------------- Menu */

export const saveCategory = async (_: Outcome, form: FormData) =>
  run("save_menu_category", { p_id: text(form, "id", 36) || null, p_name: text(form, "name", 60), p_position: Number(text(form, "position", 4)) || 0 }, "Saved.", true);
export const deleteCategory = async (_: Outcome, form: FormData) => run("delete_menu_category", { p_id: text(form, "id", 36) }, "Deleted.", true);
export const setDishAvailable = async (_: Outcome, form: FormData) =>
  run("set_dish_available", { p_id: text(form, "id", 36), p_available: form.get("value") === "on" }, undefined, true);

export async function deleteDish(_: Outcome, form: FormData): Promise<Outcome> {
  const outcome = await run("delete_menu_item", { p_id: text(form, "id", 36) }, undefined, true);
  if (outcome?.error) return outcome;
  redirect("/admin/menu");
}

export async function saveDish(_: Outcome, form: FormData): Promise<Outcome> {
  const price = toPaise(text(form, "price", 12));
  if (price === null) return { error: "Enter the price in rupees, for example 425." };
  const options = [];
  const [kinds, names, prices] = ["optionKind", "optionName", "optionPrice"].map((name) => form.getAll(name).map(String));
  for (let i = 0; i < Math.min(names.length, 20); i++) {
    if (!names[i].trim()) continue;
    const optionPrice = toPaise(prices[i]);
    if (optionPrice === null) return { error: `Enter a price for "${names[i]}".` };
    options.push({ kind: kinds[i] === "size" ? "size" : "extra", name: names[i].trim().slice(0, 60), price: optionPrice });
  }
  const id = text(form, "id", 36) || null;
  const result = await asStaff<string>("save_menu_item", {
    p_id: id,
    p_item: {
      name: text(form, "name", 80), categoryId: text(form, "category", 36), description: text(form, "description", 300), price,
      diet: text(form, "diet", 10), allergens: form.getAll("allergens").map(String).slice(0, 20), allergensChecked: form.get("allergensChecked") === "on",
      available: form.get("available") === "on", options,
    },
  });
  if (!result.ok) return { error: result.message };
  updateTag(MENU_TAG);
  if (!id) redirect(`/admin/menu/${result.data}`);
  return { done: "Saved. The public menu and the order screen now show this." };
}

/** Looks at the file itself, not at the name or type the browser claims. */
function imageType(bytes: Uint8Array) {
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.slice(from, to));
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return ["image/jpeg", "jpg"];
  if (bytes[0] === 0x89 && ascii(1, 4) === "PNG") return ["image/png", "png"];
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return ["image/webp", "webp"];
  if (ascii(4, 12) === "ftypavif") return ["image/avif", "avif"];
  return null;
}

export async function setDishPhoto(_: Outcome, form: FormData): Promise<Outcome> {
  const id = text(form, "id", 36);
  if (form.get("value") === "remove") return run("set_dish_image", { p_id: id, p_url: null }, "Photo removed.", true);

  const file = form.get("photo");
  if (!(file instanceof File) || file.size === 0 || file.size > 4 * 1024 * 1024) return { error: "Please choose a JPEG, PNG, WebP or AVIF photo under 4 MB." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = imageType(bytes);
  if (!type) return { error: "Please choose a JPEG, PNG, WebP or AVIF photo under 4 MB." };

  // The upload itself uses the server's key, so the role is checked first.
  const allowed = await asStaff<boolean>("can_manage", { p_role: "waiter" });
  if (!allowed.ok || !allowed.data) return { error: "Your role doesn't allow this." };
  const uploaded = await uploadMenuImage(`${randomBytes(12).toString("hex")}.${type[1]}`, type[0], bytes);
  if (!uploaded.ok) return { error: uploaded.message };
  return run("set_dish_image", { p_id: id, p_url: uploaded.data }, "New photo saved.", true);
}

/* ---------------------------------------------------------------- Team */

export async function saveMember(_: Outcome, form: FormData): Promise<Outcome> {
  const id = text(form, "id", 36);
  const role = text(form, "role", 20);
  const member = { p_name: text(form, "name", 80), p_role: role, p_email: text(form, "email", 254).toLowerCase(), p_phone: text(form, "phone", 20) };
  if (id) return run("save_staff", { p_user: id, ...member, p_active: form.get("active") === "on" }, "Saved.");

  const password = String(form.get("password") ?? "");
  if (member.p_name.length < 2 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(member.p_email)) return { error: "Enter their name and email address." };
  if (password.length < 10) return { error: "Use a longer password: at least 10 characters." };
  // Creating a sign-in uses the server's key, so the database says first whether this person may add this role.
  const allowed = await asStaff<boolean>("can_manage", { p_role: role });
  if (!allowed.ok || !allowed.data) return { error: "Your role doesn't allow this." };
  const account = await createAccount(member.p_email, password);
  if (!account.ok) return { error: account.message };
  const saved = await run("save_staff", { p_user: account.data, ...member, p_active: true }, `${member.p_name} can now sign in at /staff.`);
  if (saved?.error) await deleteAccount(account.data);
  return saved;
}

export async function resetPassword(_: Outcome, form: FormData): Promise<Outcome> {
  const password = String(form.get("password") ?? "");
  if (password.length < 10) return { error: "Use a longer password: at least 10 characters." };
  const team = await asStaff<{ id: string; name: string; role: Role }[]>("team");
  const member = team.ok ? team.data.find((item) => item.id === text(form, "id", 36)) : undefined;
  const allowed = member && (await asStaff<boolean>("can_manage", { p_role: member.role }));
  if (!member || !allowed?.ok || !allowed.data) return { error: "Your role doesn't allow this." };
  const result = await setAccountPassword(member.id, password);
  return result.ok ? { done: `New password set for ${member.name}.` } : { error: result.message };
}

/* ---------------------------------------------------------------- Tables and settings */

export const saveTable = async (_: Outcome, form: FormData) =>
  run("save_table", {
    p_table: text(form, "id", 3), p_seats: Number(text(form, "seats", 2)) || null, p_min: Number(text(form, "min", 2)) || null, p_active: form.get("active") === "on",
  }, "Saved.");

export const saveSettings = async (_: Outcome, form: FormData) =>
  run("save_settings", {
    p: Object.fromEntries(["legalName", "address", "gstin", "taxPercent", "serviceChargePercent", "cashierDiscountPercent", "receiptFooter"].map((name) => [name, text(form, name, 300)])),
  }, "Saved. New bills use these settings.");
