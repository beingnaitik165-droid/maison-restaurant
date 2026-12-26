"use client";

import { useRef, type ReactNode } from "react";
import { useGSAP } from "@gsap/react";
import { gsap, media, SplitText } from "@/lib/gsap";

type RevealTextProps = {
  as?: "h1" | "h2" | "p";
  id?: string;
  className?: string;
  children: ReactNode;
  /**
   * "lines": each line rises from behind a mask, once (headings).
   * "words": words light up one by one as the reader scrolls (quotes).
   */
  effect?: "lines" | "words";
};

/** Typographic reveal. The text is ordinary server-rendered HTML until the animation starts. */
export function RevealText({ as: Tag = "h2", id, className, children, effect = "lines" }: RevealTextProps) {
  const ref = useRef<HTMLHeadingElement & HTMLParagraphElement>(null);

  useGSAP(
    () => {
      const element = ref.current;
      if (!element) return;

      const mm = gsap.matchMedia();
      mm.add(media.motion, () => {
        const byLine = effect === "lines";
        // autoSplit re-splits when the fonts arrive or the line breaks change.
        const split = SplitText.create(element, {
          type: byLine ? "lines" : "words",
          mask: byLine ? "lines" : undefined,
          linesClass: "split-line",
          autoSplit: byLine,
          aria: "none",
          onSplit: (self) =>
            byLine
              ? gsap.from(self.lines, {
                  yPercent: 112,
                  duration: 1.2,
                  stagger: 0.11,
                  ease: "expo.out",
                  scrollTrigger: { trigger: element, start: "top 86%", once: true },
                })
              : gsap.from(self.words, {
                  opacity: 0.18,
                  stagger: 0.1,
                  ease: "none",
                  scrollTrigger: { trigger: element, start: "top 82%", end: "top 45%", scrub: 0.6 },
                }),
        });
        return () => split.revert();
      });
    },
    { scope: ref, dependencies: [effect] },
  );

  return (
    <Tag ref={ref} id={id} className={className}>
      {children}
    </Tag>
  );
}
