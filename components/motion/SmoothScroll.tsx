"use client";

import Lenis from "lenis";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import { gsap, ScrollTrigger } from "@/lib/gsap";

type SmoothScrollControls = {
  /** Stops smooth scrolling (e.g. while the mobile menu is open). */
  lock: () => void;
  /** Resumes smooth scrolling. */
  unlock: () => void;
};

const noop: SmoothScrollControls = { lock: () => {}, unlock: () => {} };
const SmoothScrollContext = createContext<SmoothScrollControls>(noop);

export function useSmoothScroll() {
  return useContext(SmoothScrollContext);
}

/** Staff screens are tools: they scroll natively and have their own navigation. */
export const isStaffPath = (path: string) => /^\/(staff|admin)(\/|$)/.test(path);

/* Expo-out curve, close to the MAISON easing (0.22, 1, 0.36, 1). */
const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

/**
 * Lenis smooth scrolling, driven by the GSAP ticker so ScrollTrigger and
 * Lenis share one frame loop. Disabled entirely when the user prefers reduced motion:
 * the page then scrolls natively and nothing is created.
 */
export function SmoothScroll({ children }: { children: ReactNode }) {
  const lenisRef = useRef<Lenis | null>(null);
  const staff = isStaffPath(usePathname());

  useEffect(() => {
    if (staff || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const lenis = new Lenis({
      duration: 1.2,
      easing: easeOutExpo,
      smoothWheel: true,
      // Lenis handles in-page #links itself. Every section's own top padding clears the fixed header.
      anchors: { duration: 1.6 },
    });

    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);

    const unsubscribe = lenis.on("scroll", () => ScrollTrigger.update());
    lenisRef.current = lenis;

    // Web fonts change text heights, so measure the scroll positions again once they are in.
    let active = true;
    document.fonts.ready.then(() => {
      if (!active) return;
      ScrollTrigger.refresh();
      // Arriving from another page at /#section: go there again now that heights are final.
      const target = window.location.hash.length > 1 && document.getElementById(window.location.hash.slice(1));
      if (target) lenis.scrollTo(target, { immediate: true, force: true });
    });

    return () => {
      active = false;
      unsubscribe();
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [staff]);

  const lock = useCallback(() => {
    if (lenisRef.current) lenisRef.current.stop();
    else document.body.style.overflow = "hidden";
  }, []);

  const unlock = useCallback(() => {
    if (lenisRef.current) lenisRef.current.start();
    else document.body.style.overflow = "";
  }, []);

  const value = useMemo(() => ({ lock, unlock }), [lock, unlock]);

  return <SmoothScrollContext.Provider value={value}>{children}</SmoothScrollContext.Provider>;
}
