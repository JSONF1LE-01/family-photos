"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "Photos" },
  { href: "/boards", label: "Boards" },
  { href: "/private", label: "Private boards" },
  { href: "/upload", label: "Upload" },
];

export function Header() {
  const path = usePathname();
  const active = (href: string) => (href === "/" ? path === "/" || path.startsWith("/photo") : path.startsWith(href));
  return (
    <header className="site-header">
      <Link href="/" className="wordmark">Jason&rsquo;s photos</Link>
      <nav aria-label="Main">
        {links.map((l) => (
          <Link key={l.href} href={l.href} className="nav-link" aria-current={active(l.href) ? "page" : undefined}>
            {l.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
