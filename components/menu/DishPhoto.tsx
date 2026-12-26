import Image from "next/image";
import type { Dish } from "@/lib/menu/types";

type DishPhotoProps = { dish: Pick<Dish, "name" | "imageUrl">; sizes: string; className?: string; small?: boolean };

/** The dish's own photograph, or a quiet monogram plate until it has one. Never another dish's picture. */
export function DishPhoto({ dish, sizes, className = "", small }: DishPhotoProps) {
  return (
    <div className={`relative overflow-hidden bg-ink-700 ${className}`}>
      {dish.imageUrl ? (
        <Image src={dish.imageUrl} alt={small ? "" : dish.name} fill sizes={sizes} quality={75} className="photo-grade object-cover" />
      ) : (
        <div className="dish-placeholder absolute inset-0 grid place-items-center" role={small ? undefined : "img"} aria-label={small ? undefined : `${dish.name}, no photograph yet`}>
          <span aria-hidden="true" className="grid aspect-square h-[62%] place-items-center rounded-full border border-gold-300/35 outline outline-1 outline-offset-[-10%] outline-gold-300/20">
            <span className={`font-display italic leading-none text-gold-300/80 ${small ? "text-xl" : "text-6xl"}`}>{dish.name[0]}</span>
          </span>
        </div>
      )}
    </div>
  );
}
