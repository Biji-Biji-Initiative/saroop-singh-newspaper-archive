"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "Story", also: ["/half-mile"] },
  { href: "/articles", label: "Clippings", also: [] },
  { href: "/gallery", label: "Photographs", also: [] },
  { href: "/remember", label: "Add a memory", also: ["/contribute"] },
];

export function Header() {
  const pathname = usePathname() || "/";
  const isHere = (href: string, also: string[]) =>
    pathname === href || (href !== "/" && pathname.startsWith(`${href}/`)) || also.includes(pathname);

  return (
    <header className="masthead">
      <div className="page">
        <Link href="/" className="nameplate">Saroop Singh</Link>
        <nav aria-label="Main">
          <ul>
            {links.map(link => (
              <li key={link.href}>
                <Link href={link.href} aria-current={isHere(link.href, link.also) ? "page" : undefined}>
                  <span>{link.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
