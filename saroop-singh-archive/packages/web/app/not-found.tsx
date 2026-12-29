import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return (
    <main className="page py-16 sm:py-24">
      <h1 className="headline text-7xl sm:text-9xl">Nothing here</h1>
      <p className="mt-4 max-w-[34rem]">This address doesn&rsquo;t lead anywhere. The page may have moved when the site was rebuilt in December 2026.</p>
      <p className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-3">
        <Link className="button button-marker" href="/">His story</Link>
        <Link className="gothic inline-flex min-h-11 items-center text-2xl" href="/articles"><span className="link">Search the clippings</span></Link>
      </p>
    </main>
  );
}
