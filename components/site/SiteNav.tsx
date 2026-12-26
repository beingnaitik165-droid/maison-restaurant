"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Magnetic } from "@/components/motion/Magnetic";
import { isStaffPath, useSmoothScroll } from "@/components/motion/SmoothScroll";
import { Wordmark } from "./Wordmark";

const NAV_LINKS = [
  { label: "Home", section: "top" },
  { label: "Our Story", section: "story" },
  { label: "Menu", section: "menu" },
  { label: "Experiences", section: "experiences" },
  { label: "Contact", section: "contact" },
] as const;

/** Works from every page; on the home page smooth scrolling takes over. */
const sectionUrl = (id: string) => `/#${id}`;

const RESERVE_HREF = "/reserve";

/*
 * The header takes its colours from the section behind it (data-tone on each section):
 * "photo" = transparent, "dark" = ink glass, "light" = ivory glass with burgundy accents.
 */
type Tone = "photo" | "dark" | "light";

const goldAccent = { "--accent": "var(--color-gold-300)" } as CSSProperties;
const wineAccent = { "--accent": "var(--color-wine-700)", "--on-accent": "var(--color-ivory-100)" } as CSSProperties;

const TONES: Record<Tone, string> = {
  photo: "bg-transparent border-transparent text-ivory-100",
  dark: "bg-ink-900/80 backdrop-blur-xl border-[var(--hairline-dark)] text-ivory-100",
  light: "bg-ivory-100/85 backdrop-blur-xl border-[var(--hairline-light)] text-ink-900",
};

/*
 * Links to home page sections are plain <a> tags on purpose: Lenis intercepts #anchor clicks
 * to scroll smoothly. Next.js <Link> would also handle the click and conflict with it.
 */
export function SiteNav() {
  const [tone, setTone] = useState<Tone>("photo");
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState("/#top");
  const progressRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const { lock, unlock } = useSmoothScroll();
  const pathname = usePathname();

  // Header state on scroll: colours, progress line, current section.
  useEffect(() => {
    const update = () => {
      // Sections can overlap (the story slides over the hero), so the last match is the one on top.
      const behind = [...document.querySelectorAll<HTMLElement>("[data-tone]")].findLast((item) => {
        const box = item.getBoundingClientRect();
        return box.top <= 48 && box.bottom > 48;
      });
      setTone((behind?.dataset.tone as Tone | undefined) ?? "dark");

      const range = document.documentElement.scrollHeight - window.innerHeight;
      progressRef.current?.style.setProperty("transform", `scaleX(${range > 0 ? window.scrollY / range : 0})`);

      // Current link: the section crossing the middle of the screen. The footer is too short
      // to get there, so the end of the page counts as Contact.
      const middle = window.innerHeight / 2;
      const section = [...document.querySelectorAll("main section[id]")].findLast((item) => {
        const box = item.getBoundingClientRect();
        return box.top <= middle && box.bottom > middle;
      });
      setCurrent(range - window.scrollY < 4 ? "/#contact" : section ? `/#${section.id}` : "");
    };
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    let frame = requestAnimationFrame(update);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [pathname]);

  // Escape and desktop widths close the mobile panel.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    const onResize = () => {
      if (window.matchMedia("(min-width: 1024px)").matches) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, [open]);

  // While the panel is open, stop page scrolling. Cleanup restores it on close.
  useEffect(() => {
    if (!open) return;
    lock();
    return () => unlock();
  }, [open, lock, unlock]);

  const closeMenu = () => setOpen(false);

  // The staff area has its own navigation.
  if (isStaffPath(pathname)) return null;

  const headerTone: Tone = open ? "dark" : tone;

  return (
    <>
      <header
        style={headerTone === "light" ? wineAccent : goldAccent}
        className={`fixed inset-x-0 top-0 z-50 border-b transition-[background-color,border-color,color] duration-[var(--duration-ui)] ease-maison ${TONES[headerTone]}`}
      >
        <div className="mx-auto flex h-20 max-w-[var(--container-maison)] items-center justify-between px-[var(--spacing-gutter)] md:h-24">
          {pathname === "/" ? (
            <a href={sectionUrl("top")} aria-label="MAISON, back to top" onClick={closeMenu} className="shrink-0">
              <Wordmark className="h-7 w-auto md:h-8" />
            </a>
          ) : (
            <Link href="/" aria-label="MAISON, home page" onClick={closeMenu} className="shrink-0">
              <Wordmark className="h-7 w-auto md:h-8" />
            </Link>
          )}

          <nav aria-label="Primary" className="hidden items-center gap-6 lg:flex xl:gap-10">
            {NAV_LINKS.map((link) => (
              <NavLink key={sectionUrl(link.section)} href={sectionUrl(link.section)} current={pathname === "/" && current === sectionUrl(link.section)}>
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-4 md:gap-6">
            <Magnetic className="hidden md:block">
              <Link href={RESERVE_HREF} className="btn-maison">
                Reserve a Table
              </Link>
            </Magnetic>
            <button
              ref={toggleRef}
              type="button"
              aria-expanded={open}
              aria-controls={menuId}
              aria-label={open ? "Close menu" : "Open menu"}
              onClick={() => setOpen((value) => !value)}
              className="relative flex h-11 w-11 items-center justify-center lg:hidden"
            >
              <span
                aria-hidden="true"
                className={`absolute block h-px w-6 bg-current transition-transform duration-[var(--duration-ui)] ease-maison ${
                  open ? "rotate-45" : "-translate-y-[5px]"
                }`}
              />
              <span
                aria-hidden="true"
                className={`absolute block h-px w-6 bg-current transition-transform duration-[var(--duration-ui)] ease-maison ${
                  open ? "-rotate-45" : "translate-y-[5px]"
                }`}
              />
            </button>
          </div>
        </div>
        <div
          ref={progressRef}
          aria-hidden="true"
          className="absolute inset-x-0 -bottom-px h-px origin-left scale-x-0 bg-[var(--accent)]"
        />
      </header>

      <div
        id={menuId}
        aria-hidden={!open}
        className={`fixed inset-0 z-40 flex flex-col bg-ink-900 px-[var(--spacing-gutter)] pt-32 pb-12 text-ivory-100 transition-[opacity,visibility] duration-[var(--duration-reveal)] ease-maison lg:hidden ${
          open ? "visible opacity-100" : "invisible opacity-0 pointer-events-none"
        }`}
      >
        <nav aria-label="Mobile" className="flex flex-col">
          {NAV_LINKS.map((link, index) => (
            <a
              key={sectionUrl(link.section)}
              href={sectionUrl(link.section)}
              onClick={closeMenu}
              tabIndex={open ? 0 : -1}
              style={{ transitionDelay: open ? `${120 + index * 70}ms` : "0ms" }}
              className={`type-h2 block border-b border-[var(--hairline-dark)] py-4 transition-[opacity,transform] duration-[var(--duration-reveal)] ease-maison hover:text-gold-300 focus-visible:text-gold-300 ${
                open ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
              }`}
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="mt-auto">
          <Link
            href={RESERVE_HREF}
            onClick={closeMenu}
            tabIndex={open ? 0 : -1}
            className="btn-maison w-full"
            style={goldAccent}
          >
            Reserve a Table
          </Link>
        </div>
      </div>
    </>
  );
}

function NavLink({ href, current, children }: { href: string; current: boolean; children: ReactNode }) {
  return (
    <a
      href={href}
      aria-current={current ? "location" : undefined}
      className="group relative inline-block py-2 text-label uppercase tracking-[var(--text-label--letter-spacing)] opacity-85 transition-opacity duration-[var(--duration-ui)] ease-maison hover:opacity-100 focus-visible:opacity-100 aria-[current]:opacity-100"
    >
      {children}
      <span
        aria-hidden="true"
        className="absolute inset-x-0 -bottom-0.5 h-px origin-left scale-x-0 bg-[var(--accent)] transition-transform duration-[var(--duration-ui)] ease-maison group-hover:scale-x-100 group-focus-visible:scale-x-100 group-aria-[current]:scale-x-100"
      />
    </a>
  );
}
