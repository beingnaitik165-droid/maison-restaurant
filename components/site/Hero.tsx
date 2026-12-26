"use client";

import Link from "next/link";
import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import { Magnetic } from "@/components/motion/Magnetic";
import { MaskedWords } from "@/components/motion/MaskedWords";
import { gsap, media } from "@/lib/gsap";
import { photos } from "@/lib/photos";
import { PhotoFrame } from "./PhotoFrame";

/* Placeholder copy. The final headline comes from the restaurant. */
const HEADLINE_LINES = ["Dinner,", "composed", "with patience."];

/**
 * Cinematic hero, held in place while the visitor scrolls:
 *   1. the headline sits beside the plate,
 *   2. the camera moves in until the plate fills the screen and a second line appears,
 *   3. the next section slides over it like a curtain (see .hero-curtain in globals.css).
 *
 * The entrance is pure CSS, so it starts with the first paint and never flashes.
 * With reduced motion the hero is one ordinary, still screen.
 */
export function Hero() {
  const scope = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(media.motion, () => {
        const plate = scope.current?.querySelector<HTMLElement>(".hero-plate");
        if (!plate) return;

        // Where the plate has to go so that the food sits just above the middle of the screen.
        const scale = () => Math.max(window.innerWidth * 1.04, window.innerHeight * 0.8) / plate.offsetWidth;
        const x = () => window.innerWidth / 2 - (plate.offsetLeft + plate.offsetWidth / 2);
        const y = () => window.innerHeight * 0.45 - (plate.offsetTop + plate.offsetHeight * 0.56);

        gsap
          .timeline({
            defaults: { ease: "none" },
            scrollTrigger: {
              trigger: scope.current,
              start: "top top",
              end: () => `+=${window.innerHeight * 1.1}`,
              scrub: 0.5,
              invalidateOnRefresh: true,
            },
          })
          .to(plate, { x, y, scale, duration: 1, ease: "power1.inOut" }, 0)
          .to(".hero-content", { yPercent: -22, autoAlpha: 0, duration: 0.42 }, 0)
          .to(".hero-cue", { autoAlpha: 0, duration: 0.15 }, 0)
          .fromTo(".hero-shade", { opacity: 0 }, { opacity: 1, duration: 0.5 }, 0.35)
          .set(".hero-phrase", { opacity: 1 }, 0.5)
          .fromTo(".hero-phrase .masked-word", { yPercent: 115, y: 0 }, { yPercent: 0, y: 0, duration: 0.3, stagger: 0.035, ease: "power3.out" }, 0.52);

        // Recedes while the next section covers it.
        gsap.to(".hero-stage-inner", {
          scale: 0.92,
          opacity: 0.35,
          ease: "none",
          scrollTrigger: {
            trigger: scope.current,
            start: () => `top+=${window.innerHeight * 1.1} top`,
            end: "bottom bottom",
            scrub: true,
            invalidateOnRefresh: true,
          },
        });
      });

      // The photograph leans a few pixels towards the mouse, for depth.
      mm.add(media.pointer, () => {
        const section = scope.current;
        if (!section) return;
        const x = gsap.quickTo(".hero-drift", "x", { duration: 1.6, ease: "power3.out" });
        const y = gsap.quickTo(".hero-drift", "y", { duration: 1.6, ease: "power3.out" });
        const onMove = (event: PointerEvent) => {
          x((event.clientX / window.innerWidth - 0.5) * -22);
          y((event.clientY / window.innerHeight - 0.5) * -14);
        };
        section.addEventListener("pointermove", onMove);
        return () => section.removeEventListener("pointermove", onMove);
      });
    },
    { scope },
  );

  return (
    <section id="top" ref={scope} data-tone="photo" aria-labelledby="hero-title" className="hero-section surface-ink relative">
      <div className="sticky top-0 h-svh min-h-[36rem] overflow-hidden">
        <div className="hero-stage-inner relative isolate h-full">
          <div aria-hidden="true" className="absolute inset-0 -z-10">
            <div className="hero-atmosphere absolute inset-0" />
            <div className="grain absolute inset-0" />
          </div>

          <div className="hero-plate hero-photo-mask">
            <div className="hero-drift absolute -inset-4">
              <PhotoFrame photo={photos.hero} sizes="(min-width: 1024px) 104vw, 170vw" className="hero-photo h-full w-full" preload />
            </div>
            <div aria-hidden="true" className="hero-veil absolute inset-0 bg-ink-900" />
          </div>

          <div aria-hidden="true" className="hero-shade absolute inset-x-0 bottom-0 h-1/2" />

          <div className="hero-content relative z-10 mx-auto flex h-full w-full max-w-[var(--container-maison)] flex-col justify-end px-[var(--spacing-gutter)] pb-[clamp(2rem,6svh,5rem)] lg:justify-center lg:pb-0 lg:pt-20">
            <p className="hero-eyebrow eyebrow">Fine dining</p>

            <h1 id="hero-title" className="hero-title mt-5 max-w-[14ch] lg:mt-6">
              {HEADLINE_LINES.map((line, index) => (
                <span key={line} className="block overflow-hidden pb-[0.08em]">
                  <span className="hero-line-inner block" style={{ animationDelay: `${0.25 + index * 0.13}s` }}>
                    {index === HEADLINE_LINES.length - 1 ? <em className="italic text-gold-300">{line}</em> : line}
                  </span>
                </span>
              ))}
            </h1>

            <p className="hero-sub mt-6 max-w-md text-body-lg text-ivory-100/75 lg:mt-10">
              A quiet dining room and seasonal cooking, built around the evening you choose.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4 lg:mt-12">
              <Magnetic className="hero-cta">
                <Link href="/reserve" className="btn-maison">
                  Reserve a Table
                </Link>
              </Magnetic>
              <a
                href="#menu"
                className="hero-cta group inline-flex items-center gap-4 py-3 text-label uppercase tracking-[var(--text-label--letter-spacing)] text-ivory-100"
              >
                Explore Menu
                <span
                  aria-hidden="true"
                  className="h-px w-10 origin-left bg-gold-300 transition-transform duration-[var(--duration-ui)] ease-maison group-hover:scale-x-150"
                />
              </a>
            </div>
          </div>

          <p className="hero-phrase type-statement pointer-events-none absolute inset-x-[var(--spacing-gutter)] bottom-[8svh] z-10 text-center">
            <MaskedWords text="Finished by hand," />
            <MaskedWords text="served in its moment." className="italic text-gold-300" />
          </p>

          <div
            aria-hidden="true"
            className="hero-cue absolute bottom-10 right-[var(--spacing-gutter)] z-10 hidden flex-col items-center gap-3 lg:flex"
          >
            <span className="eyebrow text-ivory-100/60 [writing-mode:vertical-rl]">Scroll</span>
            <span className="hero-cue-line block h-14 w-px bg-gold-300" />
          </div>
        </div>
      </div>
    </section>
  );
}
