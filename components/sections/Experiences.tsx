"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import { PhotoFrame } from "@/components/site/PhotoFrame";
import { gsap, media, ScrollTrigger } from "@/lib/gsap";
import { photos } from "@/lib/photos";

/* Sample experiences. Replace with what the restaurant really offers. */
const EXPERIENCES = [
  {
    number: "01",
    title: "The Chef Counter",
    text: "A seat facing the open kitchen. Watch each course leave the pass and hear the reasoning behind it.",
    photo: photos.counter,
    detail: photos.bar,
  },
  {
    number: "02",
    title: "The Private Table",
    text: "A quiet, walnut-lined room away from the main floor, with a menu written for the occasion you are marking.",
    photo: photos.privateTable,
    detail: photos.wineTable,
  },
  {
    number: "03",
    title: "The Seasonal Tasting",
    text: "A progression of courses that follows the market, finished by hand and presented one plate at a time.",
    photo: photos.tasting,
    detail: photos.caviar,
  },
];

/**
 * Experiences.
 * Desktop: the section holds still and the three rooms travel past sideways as you scroll.
 * Phones, tablets and reduced motion: an ordinary vertical list.
 * The two layouts are switched by the `story:` variant, which matches media.story.
 */
export function Experiences() {
  const section = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(media.story, () => {
        const element = section.current;
        const track = element?.querySelector<HTMLElement>(".story-track");
        if (!element || !track) return;

        // The stage is held in place by CSS (position: sticky), which is smoother than a
        // JavaScript pin and causes no layout shift. The section only needs enough height
        // for the sideways distance to be scrolled.
        const distance = () => Math.max(0, track.scrollWidth - window.innerWidth);
        const setHeight = () => {
          element.style.height = `${window.innerHeight + distance()}px`;
        };
        setHeight();
        ScrollTrigger.addEventListener("refreshInit", setHeight);

        const scrollTrigger = () => ({
          trigger: element,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.4,
          invalidateOnRefresh: true,
        });

        const travel = gsap.to(track, { x: () => -distance(), ease: "none", scrollTrigger: scrollTrigger() });
        gsap.fromTo(".story-progress", { scaleX: 0 }, { scaleX: 1, ease: "none", scrollTrigger: scrollTrigger() });

        // Each photograph drifts against the direction of travel inside its frame.
        gsap.utils.toArray<HTMLElement>(".story-drift").forEach((drift) => {
          gsap.fromTo(
            drift,
            { xPercent: -5 },
            {
              xPercent: 5,
              ease: "none",
              scrollTrigger: {
                trigger: drift.parentElement,
                containerAnimation: travel,
                start: "left right",
                end: "right left",
                scrub: true,
              },
            },
          );
        });

        return () => {
          ScrollTrigger.removeEventListener("refreshInit", setHeight);
          element.style.height = "";
        };
      });

      mm.add("(max-width: 63.99rem) and (prefers-reduced-motion: no-preference)", () => {
        gsap.utils.toArray<HTMLElement>(".story-item").forEach((item) => {
          gsap.from(item, {
            autoAlpha: 0,
            y: 36,
            duration: 1.1,
            ease: "expo.out",
            scrollTrigger: { trigger: item, start: "top 85%", once: true },
          });
        });
      });
    },
    { scope: section },
  );

  return (
    <section id="experiences" ref={section} data-tone="dark" className="surface-ink relative">
      <div className="story-stage relative overflow-hidden px-[var(--spacing-gutter)] py-[var(--spacing-section)] story:sticky story:top-0 story:flex story:h-svh story:items-center story:px-0 story:py-0">
        <div className="story-track mx-auto flex max-w-[var(--container-maison)] flex-col gap-20 story:mx-0 story:w-max story:max-w-none story:flex-row story:items-center story:gap-[6vw] story:px-[var(--spacing-gutter)] story:pt-20">
          <div className="story-item story:w-[40vw]">
            <p className="eyebrow">03 — Experiences</p>
            <h2 className="type-colossal mt-6">
              Three ways to spend <em className="italic text-gold-300">the evening.</em>
            </h2>
          </div>

          {EXPERIENCES.map(({ number, title, text, photo, detail }, index) => (
            <article key={number} className="story-item story:flex story:gap-[3vw]">
              <div className="story:w-[54vw]">
                <div className="photo-hover relative -mx-[var(--spacing-gutter)] aspect-[4/5] overflow-hidden sm:aspect-[3/2] story:mx-0 story:aspect-auto story:h-[56svh]">
                  <div className="story-drift absolute inset-0 story:-inset-x-[7%]">
                    <PhotoFrame photo={photo} sizes="(min-width: 1024px) 62vw, 100vw" className="h-full w-full" />
                  </div>
                  <div aria-hidden="true" className="title-shade absolute inset-x-0 bottom-0 h-1/2" />
                </div>
                {/* The title straddles the lower edge of the photograph. */}
                <h3 className="type-statement relative z-10 -mt-[0.62em] story:pl-[2vw]">{title}</h3>
                <div className="mt-5 flex gap-6 story:pl-[2vw]">
                  <span className="pt-1 font-ui text-label tracking-[var(--text-label--letter-spacing)] text-gold-300">{number}</span>
                  <p className="max-w-md text-body text-ivory-100/80">{text}</p>
                </div>
              </div>
              <div
                className={`relative ml-auto mt-10 aspect-[3/4] w-1/2 overflow-hidden story:ml-0 story:mt-0 story:aspect-auto story:h-[36svh] story:w-[17vw] ${
                  index % 2 ? "story:self-start" : "story:self-end"
                }`}
              >
                <div className="story-drift absolute inset-0 story:-inset-x-[9%]">
                  <PhotoFrame photo={detail} sizes="(min-width: 1024px) 24vw, 50vw" className="h-full w-full" />
                </div>
              </div>
            </article>
          ))}
        </div>

        <div aria-hidden="true" className="absolute inset-x-[var(--spacing-gutter)] bottom-8 hidden h-px bg-ivory-100/15 story:block">
          <div className="story-progress h-full origin-left bg-gold-300" />
        </div>
      </div>
    </section>
  );
}
