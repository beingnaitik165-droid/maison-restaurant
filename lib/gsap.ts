import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

/* Register plugins once, here, so every client component imports the same configured instance. */
gsap.registerPlugin(ScrollTrigger, SplitText);

/** Media queries shared by every animation, so they all agree on when to run. */
export const media = {
  motion: "(prefers-reduced-motion: no-preference)",
  /** Matches the `story:` Tailwind variant in globals.css. */
  story: "(min-width: 64rem) and (prefers-reduced-motion: no-preference)",
  /** A real mouse: magnetic buttons and cursor effects are skipped on touch screens. */
  pointer: "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
} as const;

export { gsap, ScrollTrigger, SplitText };
