"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

const links = [
  { href: "/", label: "Home" },
  { href: "/gallery", label: "Gallery" },
  { href: "/boards", label: "Boards" },
  { href: "/private", label: "Private boards" },
  { href: "/upload", label: "Upload" },
];

export function Header({ isAdmin }: { isAdmin: boolean }) {
  const path = usePathname();
  const router = useRouter();
  const active = (href: string) => (href === "/" ? path === "/" : href === "/gallery" ? path.startsWith("/gallery") || path.startsWith("/photo") : path.startsWith(href));
  return (
    <header className="site-header">
      <Link href="/" className="wordmark">Jason&rsquo;s photos</Link>
      <nav aria-label="Main">
        {links.map((l) => (
          <Link key={l.href} href={l.href} className="nav-link" aria-current={active(l.href) ? "page" : undefined}>
            {l.label}
          </Link>
        ))}
        {isAdmin && (
          <button
            type="button"
            className="nav-link nav-button"
            onClick={async () => { await fetch("/api/admin/logout", { method: "POST" }); router.refresh(); }}
          >
            Sign out
          </button>
        )}
      </nav>
    </header>
  );
}
