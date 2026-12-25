"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import { PhotoFrame } from "@/components/site/PhotoFrame";
import { gsap, media } from "@/lib/gsap";
import type { Photo } from "@/lib/photos";

type CinematicPhotoProps = {
  photo: Photo;
  sizes: string;
  /** Sets the shape of the frame, e.g. "aspect-[4/5] w-full". */
  className?: string;
};

/**
 * A photograph that unveils upwards from behind a mask while settling out of a slow zoom,
 * then drifts gently inside its frame as the page scrolls.
 */
export function CinematicPhoto({ photo, sizes, className = "" }: CinematicPhotoProps) {
  const frame = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(media.motion, () => {
        gsap
          .timeline({
            defaults: { duration: 1.6, ease: "expo.inOut" },
            scrollTrigger: { trigger: frame.current, start: "top 82%", once: true },
          })
          .fromTo(frame.current, { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", clearProps: "clipPath" }, 0)
          .from(".photo-zoom", { scale: 1.22, duration: 2.1, ease: "expo.out" }, 0.25);

        gsap.fromTo(
          ".photo-drift",
          { yPercent: -5 },
          {
            yPercent: 5,
            ease: "none",
            scrollTrigger: { trigger: frame.current, start: "top bottom", end: "bottom top", scrub: true },
          },
        );
      });
    },
    { scope: frame },
  );

  return (
    <div ref={frame} className={`photo-hover relative overflow-hidden ${className}`}>
      <div className="photo-drift absolute inset-x-0 -top-[7%] h-[114%]">
        <div className="photo-zoom h-full w-full">
          <PhotoFrame photo={photo} sizes={sizes} className="h-full w-full" />
        </div>
      </div>
    </div>
  );
}
