"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import { gsap, media } from "@/lib/gsap";

/** The name across the full width of the page, rising letter by letter as the page ends. */
export function FooterSignature() {
  const scope = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(media.motion, () => {
        gsap.from(".signature-letter", {
          yPercent: 105,
          duration: 1.5,
          stagger: 0.07,
          ease: "expo.out",
          scrollTrigger: { trigger: scope.current, start: "top 96%", once: true },
        });
      });
    },
    { scope },
  );

  return (
    <div ref={scope} aria-hidden="true" className="signature mx-auto mt-16 flex max-w-[var(--container-maison)] justify-between overflow-hidden text-gold-300 lg:mt-24">
      {[..."MAISON"].map((letter, index) => (
        <span key={index} className="signature-letter block">
          {letter}
        </span>
      ))}
    </div>
  );
}
