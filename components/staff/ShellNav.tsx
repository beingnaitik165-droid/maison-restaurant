"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type LinkItem = { href: string; label: string };

export function ShellNav({ links, admin }: { links: LinkItem[]; admin: LinkItem[] }) {
  const path = usePathname();
  const here = (href: string) => (href === "/staff" || href === "/admin" ? path === href : path.startsWith(href));
  const item = (link: LinkItem) => (
    <Link key={link.href} href={link.href} aria-current={here(link.href) ? "page" : undefined} className="staff-link">
      {link.label}
    </Link>
  );
  return (
    <nav aria-label="Staff" className="flex gap-1 overflow-x-auto px-3 pb-2 [scrollbar-width:none] lg:flex-col lg:overflow-visible lg:px-4">
      {links.map(item)}
      {admin.length > 0 && <p className="hidden px-3 pb-1 pt-6 text-sm text-ivory-100/50 lg:block">Management</p>}
      {admin.map(item)}
    </nav>
  );
}
