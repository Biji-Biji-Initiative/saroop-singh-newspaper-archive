import Link from "next/link";
import { pages } from "./pages";

const links = [
  ...pages.map(page => [page.href, page.label] as const),
  ["/privacy", "Privacy"],
  ["/studio/memories", "Family sign-in"],
];

export function Footer() {
  return (
    <footer className="on-ink bg-ink text-sheet">
      <div className="page flex flex-col gap-6 py-10 sm:flex-row sm:items-end sm:justify-between">
        <p className="max-w-md">
          Kept by his family. The clippings were found in NewspaperSG, the newspaper archive of Singapore&rsquo;s National
          Library.
        </p>
        <nav id="every-page" aria-label="Every page">
          <ul className="gothic flex flex-wrap gap-x-7 gap-y-1 text-xl">
            {links.map(([href, label]) => (
              <li key={href}>
                <Link className="inline-flex min-h-11 items-center" href={href}><span className="link">{label}</span></Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
