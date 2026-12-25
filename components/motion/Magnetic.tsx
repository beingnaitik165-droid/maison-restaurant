"use client";

import { useRef, type ReactNode } from "react";
import { useGSAP } from "@gsap/react";
import { gsap, media } from "@/lib/gsap";

/** Pulls its content a few pixels towards the mouse. Does nothing on touch screens. */
export function Magnetic({ children, className = "" }: { children: ReactNode; className?: string }) {
  const area = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const element = area.current;
      if (!element) return;

      const mm = gsap.matchMedia();
      mm.add(media.pointer, () => {
        const x = gsap.quickTo(".magnet", "x", { duration: 0.7, ease: "power3.out" });
        const y = gsap.quickTo(".magnet", "y", { duration: 0.7, ease: "power3.out" });

        const onMove = (event: PointerEvent) => {
          const box = element.getBoundingClientRect();
          x((event.clientX - box.left - box.width / 2) * 0.16);
          y((event.clientY - box.top - box.height / 2) * 0.28);
        };
        const onLeave = () => {
          x(0);
          y(0);
        };

        element.addEventListener("pointermove", onMove);
        element.addEventListener("pointerleave", onLeave);
        return () => {
          element.removeEventListener("pointermove", onMove);
          element.removeEventListener("pointerleave", onLeave);
        };
      });
    },
    { scope: area },
  );

  return (
    <div ref={area} className={className}>
      <div className="magnet">{children}</div>
    </div>
  );
}
