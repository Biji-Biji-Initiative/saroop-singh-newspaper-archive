"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { pages } from "./pages";

const first = ["/", "/gallery", "/timeline", "/articles"];

export function Header() {
  const pathname = usePathname() || "/";
  const menu = useRef<HTMLDialogElement>(null);
  const isHere = (href: string) => pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));

  // A page chosen from the menu, or reached with Back, is shown without the menu over it.
  // The new page begins at its top, not with a ring around the button that opened the menu.
  useEffect(() => {
    if (!menu.current?.open) return;
    menu.current.close();
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  }, [pathname]);

  // It leaves on the way down and comes back on the way up, so a long page never loses its menu. The film does this itself.
  useEffect(() => {
    const page = document.documentElement;
    let last = window.scrollY;
    const turned = () => {
      const y = window.scrollY;
      if (y < 80) page.classList.remove("menu-away");
      else if (Math.abs(y - last) > 6) page.classList.toggle("menu-away", y > last);
      if (Math.abs(y - last) > 6) last = y;
    };
    window.addEventListener("scroll", turned, { passive: true });
    return () => window.removeEventListener("scroll", turned);
  }, []);

  return (
    <header className="masthead">
      <div className="page">
        <Link href="/" className="nameplate">Saroop Singh</Link>
        <nav aria-label="Main">
          <ul>
            {pages.filter(page => first.includes(page.href)).map(page => (
              <li key={page.href}>
                <Link href={page.href} aria-current={isHere(page.href) ? "page" : undefined}><span>{page.short || page.label}</span></Link>
              </li>
            ))}
          </ul>
          {/* Before any script runs this leads to the same list at the foot of the page. */}
          <a
            href="#every-page"
            className="menu-button"
            aria-haspopup="dialog"
            onClick={event => {
              event.preventDefault();
              menu.current?.showModal();
            }}
          >
            <Menu aria-hidden="true" /> Menu
          </a>
        </nav>
      </div>
      <dialog ref={menu} className="menu" aria-label="Every page" onClick={event => event.target === menu.current && menu.current?.close()}>
        <div>
          <button type="button" className="menu-close" onClick={() => menu.current?.close()} aria-label="Close the menu"><X aria-hidden="true" /></button>
          <ul>
            {pages.map(page => (
              <li key={page.href}>
                <Link href={page.href} aria-current={isHere(page.href) ? "page" : undefined} onClick={() => isHere(page.href) && menu.current?.close()}>
                  <strong>{page.label}</strong>
                  <span>{page.note}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </dialog>
    </header>
  );
}
