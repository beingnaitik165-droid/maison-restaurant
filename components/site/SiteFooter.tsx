import Link from "next/link";
import { FooterSignature } from "./FooterSignature";
import { Wordmark } from "./Wordmark";

const LINK_STYLE =
  "text-label uppercase tracking-[var(--text-label--letter-spacing)] text-ivory-100/70 transition-colors duration-[var(--duration-ui)] ease-maison hover:text-gold-300 focus-visible:text-gold-300";

/* Fixed at build time. Update when the site is republished in a new year. */
const COPYRIGHT_YEAR = 2026;

const FOOTER_LINKS = [
  { label: "Our Story", href: "/#story" },
  { label: "Menu", href: "/#menu" },
  { label: "Experiences", href: "/#experiences" },
  { label: "Reserve", href: "/reserve" },
  { label: "Your reservation", href: "/reserve/manage" },
] as const;

export function SiteFooter() {
  return (
    <footer id="contact" className="surface-ink border-t border-[var(--hairline-dark)] overflow-hidden px-[var(--spacing-gutter)] pt-20" data-tone="dark">
      <div className="mx-auto flex max-w-[var(--container-maison)] flex-col gap-12 md:flex-row md:items-end md:justify-between">
        <div className="text-gold-300">
          <Wordmark className="h-9 w-auto" />
        </div>

        <nav aria-label="Footer" className="flex flex-wrap gap-x-10 gap-y-4">
          {FOOTER_LINKS.map((link) =>
            // Links to a #section stay plain so smooth scrolling can handle them on the home page.
            link.href.includes("#") ? (
              <a key={link.href} href={link.href} className={LINK_STYLE}>
                {link.label}
              </a>
            ) : (
              <Link key={link.href} href={link.href} className={LINK_STYLE}>
                {link.label}
              </Link>
            ),
          )}
        </nav>
      </div>

      <FooterSignature />

      <p className="mx-auto mt-6 max-w-[var(--container-maison)] text-label uppercase tracking-[var(--text-label--letter-spacing)] text-ivory-100/60 pb-10">
        © {COPYRIGHT_YEAR} MAISON. All rights reserved.
      </p>
    </footer>
  );
}
