"use client";

import { useRef, type ReactNode } from "react";
import { useGSAP } from "@gsap/react";
import { gsap } from "@/lib/gsap";

/**
 * Drifts its content slowly while the frame crosses the viewport.
 * The content is 16% taller than the frame, so no edge ever shows.
 */
export function Parallax({ children, className = "" }: { children: ReactNode; className?: string }) {
  const frame = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          ".parallax-inner",
          { yPercent: -6 },
          {
            yPercent: 6,
            ease: "none",
            scrollTrigger: { trigger: frame.current, start: "top bottom", end: "bottom top", scrub: true },
          },
        );
      });
    },
    { scope: frame },
  );

  return (
    <div ref={frame} className={`overflow-hidden ${className}`}>
      <div className="parallax-inner absolute inset-x-0 -top-[8%] h-[116%]">{children}</div>
    </div>
  );
}
