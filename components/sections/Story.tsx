import { CinematicPhoto } from "@/components/motion/CinematicPhoto";
import { Reveal } from "@/components/motion/Reveal";
import { RevealText } from "@/components/motion/RevealText";
import { photos } from "@/lib/photos";

/* Introduction: ivory editorial. An oversized statement above two overlapping photographs. */
export function Story() {
  return (
    <section
      id="story"
      data-tone="light"
      className="hero-curtain surface-ivory relative z-10 overflow-hidden px-[var(--spacing-gutter)] py-[var(--spacing-section)]"
    >
      <div className="mx-auto max-w-[var(--container-maison)]">
        <p className="eyebrow">01 — Our Story</p>
        <RevealText className="type-colossal mt-8 lg:mt-10">
          A room built for <em className="italic text-wine-700">unhurried</em> evenings.
        </RevealText>

        <div className="mt-14 lg:mt-24 lg:grid lg:grid-cols-12 lg:gap-x-10">
          {/* Bleeds off the left edge of the page. */}
          <CinematicPhoto
            photo={photos.room}
            sizes="(min-width: 1024px) 62vw, 100vw"
            className="-mx-[var(--spacing-gutter)] aspect-[4/5] lg:col-span-7 lg:mr-0"
          />

          <Reveal className="mt-14 text-body-lg leading-[1.75] text-ink-900/80 lg:col-span-4 lg:col-start-9 lg:mt-[4vw]">
            <p>
              MAISON began with a simple idea: a meal should be a place to slow down. The kitchen works with
              patience and restraint, letting each ingredient arrive at its best and leaving the rest out.
            </p>
            <p className="mt-6">
              The dining room is calm by design. Warm light, generous spacing and unhurried service let the
              conversation, and the food, take the time they need.
            </p>
          </Reveal>

          <blockquote className="mt-16 lg:col-span-4 lg:row-start-2 lg:mt-20 lg:self-end">
            <RevealText as="p" effect="words" className="type-statement italic text-wine-700">
              Restraint is the most precise form of luxury.
            </RevealText>
          </blockquote>

          {/* Overlaps the large photograph; the ivory border lifts it off the page. */}
          <CinematicPhoto
            photo={photos.winePour}
            sizes="(min-width: 1024px) 42vw, 64vw"
            className="relative z-10 ml-auto mt-14 aspect-[3/4] w-[68%] lg:col-span-5 lg:col-start-6 lg:row-start-2 lg:-mt-[22vw] lg:ml-0 lg:w-full lg:border-[14px] lg:border-ivory-100"
          />
        </div>
      </div>
    </section>
  );
}
