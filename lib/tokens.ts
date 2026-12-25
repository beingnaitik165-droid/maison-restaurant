/**
 * MAISON design tokens for JavaScript: React Three Fiber, Motion and GSAP.
 * Mirrors the values in app/globals.css. Keep the two files in sync.
 */

export const color = {
  ink900: "#0b0a09",
  ink700: "#1a1714",
  ivory100: "#f6f1e7",
  ivory200: "#ede6d6",
  wine700: "#5e1a24",
  wine500: "#7a2231",
  gold300: "#c9a96a",
  gold600: "#8a7040",
} as const;

/** Shared easing for every reveal and interaction. */
export const ease = [0.22, 1, 0.36, 1] as const;

export const duration = {
  ui: 0.6,
  reveal: 1,
  hero: 1.2,
} as const;

export const lenis = {
  duration: 1.2,
} as const;

export type MaisonColor = keyof typeof color;
