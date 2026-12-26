"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import { MaskedWords } from "@/components/motion/MaskedWords";
import { PhotoFrame } from "@/components/site/PhotoFrame";
import { gsap, media } from "@/lib/gsap";
import { photos } from "@/lib/photos";

/**
 * Arriving at the restaurant. The page opens on the street at night; scrolling walks the visitor
 * up to the lit windows and through them into the room. Reduced motion: one still photograph.
 */
export function Threshold() {
  const scope = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(media.motion, () => {
        gsap
          .timeline({
            defaults: { ease: "none" },
            scrollTrigger: { trigger: scope.current, start: "top top", end: "bottom bottom", scrub: 0.5 },
          })
          .to(".threshold-street", { scale: 3.1, duration: 0.7, ease: "power2.in" }, 0)
          .to(".threshold-title", { yPercent: -40, autoAlpha: 0, duration: 0.25 }, 0.02)
          .to(".threshold-street", { opacity: 0, duration: 0.22 }, 0.48)
          .fromTo(".threshold-room", { scale: 1.35 }, { scale: 1, duration: 0.55, ease: "power2.out" }, 0.45)
          .set(".threshold-welcome", { opacity: 1 }, 0.62)
          .fromTo(".threshold-welcome .masked-word", { yPercent: 115, y: 0 }, { yPercent: 0, y: 0, duration: 0.18, stagger: 0.03, ease: "power3.out" }, 0.64);
      });
    },
    { scope },
  );

  return (
    <section ref={scope} id="top" data-tone="photo" aria-labelledby="reserve-page-title" className="threshold surface-ink relative">
      <div className="sticky top-0 h-svh min-h-[34rem] overflow-hidden">
        <div aria-hidden="true" className="threshold-room absolute inset-0">
          <PhotoFrame photo={photos.mainMood} sizes="100vw" className="h-full w-full" />
          <div className="atmosphere-shade absolute inset-0" />
        </div>
        <div className="threshold-street absolute inset-0">
          <PhotoFrame photo={photos.facade} sizes="100vw" className="h-full w-full" preload />
          <div className="atmosphere-shade absolute inset-0" />
        </div>

        <div className="threshold-title absolute inset-x-0 bottom-0 mx-auto max-w-[var(--container-maison)] px-[var(--spacing-gutter)] pb-[9svh]">
          <p className="hero-eyebrow eyebrow">Reservations</p>
          <h1 id="reserve-page-title" className="type-colossal mt-5">
            <span className="block overflow-hidden pb-[0.1em]">
              <span className="hero-line-inner block">Come in,</span>
            </span>
            <span className="block overflow-hidden pb-[0.14em]">
              <span className="hero-line-inner block" style={{ animationDelay: "0.14s" }}>
                <em className="italic text-gold-300">choose your table.</em>
              </span>
            </span>
          </h1>
          <a href="#plan" className="hero-cta btn-maison mt-8">
            Go to the floor plan
          </a>
        </div>

        <p aria-hidden="true" className="threshold-welcome type-colossal pointer-events-none absolute inset-x-[var(--spacing-gutter)] bottom-[10svh] mx-auto max-w-[calc(var(--container-maison)-2*var(--spacing-gutter))]">
          <MaskedWords text="Good evening." className="italic text-gold-300" />
        </p>
      </div>
    </section>
  );
}
