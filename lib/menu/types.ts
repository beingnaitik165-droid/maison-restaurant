export type Diet = "veg" | "egg" | "non_veg";

/** Prices are in paise. A size replaces the dish's price; an extra is added to it. */
export type MenuOption = { id: string; kind: "size" | "extra"; name: string; price: number };

export type Dish = {
  id: string;
  slug: string;
  name: string;
  description: string;
  price: number;
  diet: Diet;
  allergens: string[];
  allergensChecked: boolean;
  available: boolean;
  imageUrl: string | null;
  imageCredit: string;
  options: MenuOption[];
};

export type MenuCategory = { id: string; slug: string; name: string; position: number; items: Dish[] };

export const DIETS: Record<Diet, string> = { veg: "Vegetarian", egg: "Contains egg", non_veg: "Non-vegetarian" };

export const ALLERGENS = ["Gluten", "Dairy", "Egg", "Nuts", "Peanut", "Soy", "Fish", "Shellfish", "Sesame", "Mustard", "Celery"];

const plain = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Search ignores capitals and accents, so "creme" finds "Crème Brûlée". */
export function searchMenu(menu: MenuCategory[], { text = "", category = "", vegetarian = false }) {
  const words = plain(text).split(/\s+/).filter(Boolean);
  return menu
    .filter((group) => !category || group.slug === category)
    .map((group) => ({
      ...group,
      items: group.items.filter((dish) => {
        if (vegetarian && dish.diet !== "veg") return false;
        const haystack = plain(`${dish.name} ${dish.description} ${group.name}`);
        return words.every((word) => haystack.includes(word));
      }),
    }))
    .filter((group) => group.items.length > 0);
}
