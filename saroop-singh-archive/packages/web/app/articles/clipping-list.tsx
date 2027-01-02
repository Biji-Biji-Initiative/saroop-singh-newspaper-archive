"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAddressSearch } from "@/hooks/useAddressSearch";
import { searchable, soundsLike } from "@/lib/words";

export type ClippingRow = {
  slug: string;
  title: string;
  cite: string;
  year: string;
  words: string;
  paper: string;
  place: string;
  people: string[];
  crop: { src: string; width: number; height: number; reads: string } | null;
};

/** The choices a filter offers: what stands in the clippings, the most frequent first. */
function choices(values: string[], least = 1) {
  const times = new Map<string, number>();
  for (const value of values) if (value) times.set(value, (times.get(value) || 0) + 1);
  return [...times].filter(([, number]) => number >= least).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

export function ClippingList({ rows: every }: { rows: ClippingRow[] }) {
  const [paper, setPaper] = useState("");
  const [place, setPlace] = useState("");
  const [person, setPerson] = useState("");
  const rows = every.filter(row => (!paper || row.paper === paper) && (!place || row.place === place) && (!person || row.people.includes(person)));
  const filters = [
    { id: "paper", label: "Newspaper", value: paper, set: setPaper, all: "All newspapers", options: choices(every.map(row => row.paper)) },
    { id: "place", label: "Place", value: place, set: setPlace, all: "All places", options: choices(every.map(row => row.place)) },
    { id: "person", label: "Also named", value: person, set: setPerson, all: "Anyone", options: choices(every.flatMap(row => row.people), 2) },
  ];
  const filtered = Boolean(paper || place || person);
  // Links such as /articles?find=Thomas open with the search already done.
  const asked = useAddressSearch().get("find") || "";
  const [typed, setFind] = useState<string | null>(null);
  const find = typed ?? asked;

  const wanted = searchable(find).split(" ").filter(Boolean);
  const exact = wanted.length ? rows.filter(row => wanted.every(word => row.words.includes(word))) : rows;
  // Only when nothing has the words as typed.
  const near = exact.length > 0 ? [] : rows.filter(row => {
    const printed = row.words.split(/[^a-z0-9]+/);
    return wanted.every(word => row.words.includes(word) || printed.some(other => soundsLike(word, other)));
  });
  const shown = exact.length > 0 ? exact : near;
  const years = [...new Set(shown.map(row => row.year))];

  // The address keeps the search, so Back from a clipping returns to these results, and they can be sent to somebody.
  useEffect(() => {
    if (typed === null) return;
    const later = window.setTimeout(() => {
      const words = typed.trim();
      window.history.replaceState(window.history.state, "", words ? `?find=${encodeURIComponent(words)}` : window.location.pathname);
    }, 250);
    return () => window.clearTimeout(later);
  }, [typed]);

  const found = shown.length === 0 ? "No clipping has" : shown.length === 1 ? "1 clipping has" : `${shown.length} clippings have`;
  const answer = near.length > 0
    ? `No clipping has “${find.trim()}”. ${near.length === 1 ? "This one has" : `These ${near.length} have`} something close to it.`
    : `${found} “${find.trim()}”.`;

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
            ? answer
            : "Try a name, a place or a race: Thomas, Ipoh, relay."}
        </p>
      </form>
      <div role="group" aria-label="Filters" className="mt-4 grid max-w-4xl gap-4 sm:grid-cols-3">
        {filters.map(filter => (
          <label key={filter.id} className="block">
            <span className="gothic text-xl">{filter.label}</span>
            <select value={filter.value} onChange={event => filter.set(event.target.value)} className="field mt-1">
              <option value="">{filter.all}</option>
              {filter.options.map(([value, number]) => <option key={value} value={value}>{value} ({number})</option>)}
            </select>
          </label>
        ))}
      </div>
      {(filtered || shown.length === 0) && (
        <p className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
          <span role="status">{shown.length === 1 ? "1 clipping" : `${shown.length} clippings`}</span>
          <button type="button" className="button" onClick={() => { setFind(""); setPaper(""); setPlace(""); setPerson(""); }}>Show all {every.length}</button>
        </p>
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
