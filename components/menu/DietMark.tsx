import { DIETS, type Diet } from "@/lib/menu/types";

export function DietMark({ diet }: { diet: Diet }) {
  return <span role="img" aria-label={DIETS[diet]} title={DIETS[diet]} className="diet-mark" data-diet={diet} />;
}
