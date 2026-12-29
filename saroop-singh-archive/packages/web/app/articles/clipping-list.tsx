"use client";

import Link from "next/link";
import { useState } from "react";
import { useAddressSearch } from "@/hooks/useAddressSearch";

export type ClippingRow = {
  slug: string;
  title: string;
  cite: string;
  year: string;
  words: string;
  crop: { src: string; width: number; height: number; reads: string } | null;
};

const plain = (text: string) => text.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "");

export function ClippingList({ rows }: { rows: ClippingRow[] }) {
  // Links such as /articles?find=Thomas open with the search already done.
  const asked = useAddressSearch().get("find") || "";
  const [typed, setFind] = useState<string | null>(null);
  const find = typed ?? asked;

  const wanted = plain(find.trim()).split(/\s+/).filter(Boolean);
  const shown = wanted.length ? rows.filter(row => wanted.every(word => row.words.includes(word))) : rows;
  const years = [...new Set(shown.map(row => row.year))];

  return (
    <>
      <form role="search" className="mt-7 max-w-2xl" onSubmit={event => event.preventDefault()}>
        <label htmlFor="find" className="gothic block text-2xl">Search the clippings</label>
        <input
          id="find"
          type="search"
          value={find}
          onChange={event => setFind(event.target.value)}
          className="field mt-2"
          autoComplete="off"
          enterKeyHint="search"
        />
        <p className="mt-2 min-h-7 text-base text-lead" role="status">
          {wanted.length
            ? `${shown.length === 0 ? "No clipping has" : shown.length === 1 ? "1 clipping has" : `${shown.length} clippings have`} “${find.trim()}”.`
            : "Try a name, a place or a race: Thomas, Ipoh, relay."}
        </p>
      </form>
      {shown.length === 0 && (
        <button type="button" className="button mt-4" onClick={() => setFind("")}>Show all {rows.length} clippings</button>
      )}
      {years.map(year => (
        <section key={year} className="mt-10 border-t-[3px] border-ink pt-4" aria-label={year}>
          <h2 className="headline text-6xl">{year}</h2>
          <ul className="mt-4 space-y-10">
            {shown.filter(row => row.year === year).map(row => (
              <li key={row.slug}>
                <Link href={`/articles/${row.slug}`} className="group grid gap-3 min-[900px]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] min-[900px]:items-start min-[900px]:gap-10">
                  <span className="block">
                    <span className="gothic block text-lg text-lead">{row.cite}</span>
                    <span className="headline mt-1 block text-3xl sm:text-4xl"><span className="group-hover:bg-marker">{row.title}</span></span>
                  </span>
                  {row.crop && (
                    <span className="cutting">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={row.crop.src} width={row.crop.width} height={row.crop.height} alt={row.crop.reads} loading="lazy" decoding="async" />
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
