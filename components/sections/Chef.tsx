import { CinematicPhoto } from "@/components/motion/CinematicPhoto";
import { Reveal } from "@/components/motion/Reveal";
import { RevealText } from "@/components/motion/RevealText";
import { photos } from "@/lib/photos";

/* The three tall panels step down and up the page like the bays of a building. */
const PANELS = [
  { label: "Fire", photo: photos.fire, offset: "" },
  { label: "Knife", photo: photos.knife, offset: "mt-[14vw] lg:mt-[9vw]" },
  { label: "Hand", photo: photos.chef, offset: "mt-[6vw] lg:mt-[3.5vw]" },
];

/* The kitchen: minimalist and architectural, on ivory. */
export function Chef() {
  return (
    <section id="chef" data-tone="light" className="surface-ivory relative px-[var(--spacing-gutter)] pb-[8vw] pt-[var(--spacing-section)]">
      <div className="mx-auto max-w-[var(--container-maison)]">
        <p className="eyebrow">04 — The Kitchen</p>
        <div className="lg:grid lg:grid-cols-12 lg:items-end lg:gap-x-10">
          <RevealText className="type-colossal mt-8 lg:col-span-8 lg:mt-10">
            Precision, patience and a little <em className="italic text-wine-700">restraint.</em>
          </RevealText>
          <Reveal className="hairline mt-10 border-t pt-8 text-body-lg leading-[1.75] text-ink-900/80 lg:col-span-4 lg:mt-0">
            <p>
              Every dish is reduced to what it needs. The kitchen works with the same discipline at every
              service: clean lines on the plate, exact timing, and nothing added for show.
            </p>
          </Reveal>
        </div>

        <div className="mt-16 grid grid-cols-3 gap-3 lg:mt-24 lg:gap-10">
          {PANELS.map(({ label, photo, offset }) => (
            <figure key={label} className={offset}>
              <CinematicPhoto photo={photo} sizes="30vw" className="aspect-[1/2] w-full lg:aspect-[2/3]" />
              <figcaption className="mt-4 text-label uppercase tracking-[0.12em] text-wine-700 lg:tracking-[var(--text-label--letter-spacing)]">
                {label}
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
