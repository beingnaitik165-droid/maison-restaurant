"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import { MaskedWords } from "@/components/motion/MaskedWords";
import { PhotoFrame } from "@/components/site/PhotoFrame";
import { gsap, media } from "@/lib/gsap";
import { photos } from "@/lib/photos";

/* Small photographs around the central one. Positions are relative to the screen. */
const FRAGMENTS = [
  { photo: photos.pass, place: "left-[-8%] top-[13%] w-[40vw] aspect-[3/4] lg:left-[5%] lg:top-[15%] lg:w-[17vw]" },
  { photo: photos.redGlass, place: "right-[-6%] top-[17%] w-[36vw] aspect-[3/4] lg:right-[6%] lg:top-[19%] lg:w-[15vw]" },
  { photo: photos.lamp, place: "left-[6%] bottom-[7%] w-[34vw] aspect-[4/5] lg:left-[18%] lg:bottom-[5%] lg:w-[12vw]" },
  { photo: photos.candles, place: "right-[4%] bottom-[9%] w-[42vw] aspect-[3/2] lg:right-[15%] lg:bottom-[7%] lg:w-[18vw]" },
  { photo: photos.bread, place: "max-lg:hidden lg:left-[37%] lg:top-[13%] lg:w-[13vw] lg:aspect-[3/2]" },
  { photo: photos.cheesecake, place: "max-lg:hidden lg:left-[46%] lg:bottom-[4%] lg:w-[10vw] lg:aspect-square" },
];

/**
 * Restaurant atmosphere: the evening in fragments.
 * The screen holds still while the small photographs fly past the viewer, the night photograph
 * in the middle opens to full screen, carrying the page from ivory into the dark.
 * Reduced motion: one still, full-screen photograph.
 */
export function Atmosphere() {
  const section = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(media.motion, () => {
        const element = section.current;
        if (!element) return;
        const fragments = gsap.utils.toArray<HTMLElement>(".night-fragment");

        // On the way in, the fragments rise at different speeds.
        fragments.forEach((fragment, index) => {
          gsap.from(fragment.firstElementChild, {
            y: () => window.innerHeight * (0.04 + (index % 3) * 0.12),
            ease: "none",
            scrollTrigger: { trigger: element, start: "top bottom", end: "top top", scrub: true, invalidateOnRefresh: true },
          });
        });

        const away = (axis: "x" | "y") => (_: number, target: HTMLElement) => {
          const horizontal = axis === "x";
          const middle = horizontal
            ? target.offsetLeft + target.offsetWidth / 2 - window.innerWidth / 2
            : target.offsetTop + target.offsetHeight / 2 - window.innerHeight / 2;
          return middle * 2.6;
        };

        gsap
          .timeline({
            defaults: { ease: "none" },
            scrollTrigger: {
              trigger: element,
              start: "top top",
              end: "bottom bottom",
              scrub: 0.4,
              invalidateOnRefresh: true,
              onUpdate: (self) => {
                element.dataset.tone = self.progress > 0.54 ? "photo" : "light";
              },
            },
          })
          .to(fragments, { x: away("x"), y: away("y"), scale: 1.9, duration: 0.62, ease: "power1.in" }, 0)
          .fromTo(
            ".night-window",
            // Same shapes as .night-window in globals.css, written out in full so that every side animates.
            { clipPath: () => (window.innerWidth >= 1024 ? "inset(34% 33% 30% 33%)" : "inset(33% 24% 33% 24%)") },
            { clipPath: "inset(0% 0% 0% 0%)", duration: 0.62, ease: "power1.inOut" },
            0,
          )
          .fromTo(".night-photo", { scale: 1.3 }, { scale: 1, duration: 1 }, 0)
          .fromTo(".night-shade", { opacity: 0 }, { opacity: 1, duration: 0.25 }, 0.45)
          .fromTo(".night-phrase .masked-word", { yPercent: 115, y: 0 }, { yPercent: 0, y: 0, duration: 0.2, stagger: 0.025, ease: "power3.out" }, 0.6);
      });
    },
    { scope: section },
  );

  return (
    <section ref={section} data-tone="light" aria-label="The dining room at night" className="night-section relative">
      <div className="night-stage sticky top-0 isolate h-svh min-h-[30rem] overflow-hidden text-ivory-100">
        <div className="night-window absolute inset-0">
          <div className="night-photo absolute inset-0">
            <PhotoFrame photo={photos.evening} sizes="100vw" className="h-full w-full" />
          </div>
          <div aria-hidden="true" className="night-shade atmosphere-shade absolute inset-0" />
          <div className="absolute inset-x-0 bottom-0 mx-auto max-w-[var(--container-maison)] px-[var(--spacing-gutter)] pb-[9svh]">
            <p className="night-phrase type-colossal">
              <MaskedWords text="The lights go low." />
              <MaskedWords text="Stay a while." className="italic text-gold-300" />
            </p>
          </div>
        </div>

        {FRAGMENTS.map(({ photo, place }) => (
          <div key={photo.src} className={`night-fragment absolute z-10 ${place}`}>
            <PhotoFrame photo={photo} sizes="(min-width: 1024px) 30vw, 60vw" className="h-full w-full" />
          </div>
        ))}
      </div>
    </section>
  );
}
