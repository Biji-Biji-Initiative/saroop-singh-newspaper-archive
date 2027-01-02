"use client";

import { Search, Star } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { OpenPicture, PhotographViewer } from "@/components/photograph-viewer";
import { useStars } from "@/components/use-stars";
import { VersionStrip } from "@/components/version-strip";
import type { ViewerPhotograph } from "@/lib/viewer-photographs";

export type WallSection = { id: string; title: string; words: string; photographs: string[] };

const versionsOf = (photograph: ViewerPhotograph) => photograph.pictures.length - 1;

function matches(photograph: ViewerPhotograph, words: string[]) {
  const text = [photograph.title, photograph.heading, photograph.line, ...photograph.tags, ...photograph.pictures.flatMap(picture => [picture.name, picture.label])].join(" ").toLowerCase();
  return words.every(word => text.includes(word));
}

/** Every photograph with all of its versions in view, and a search over both. */
export function PhotographWall({ photographs, sections }: { photographs: ViewerPhotograph[]; sections: WallSection[] }) {
  const [query, setQuery] = useState("");
  const [onlyStarred, setOnlyStarred] = useState(false);
  const { starred } = useStars();
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const byId = useMemo(() => new Map(photographs.map(photograph => [photograph.id, photograph])), [photographs]);
  const favourites = photographs.flatMap(photograph => photograph.pictures
    .filter(picture => starred.includes(picture.id === "original" ? photograph.id : picture.id))
    .map(picture => ({ photograph, picture })));
  const showStarred = onlyStarred && favourites.length > 0;
  const found = sections
    .map(section => ({ ...section, shown: section.photographs.map(id => byId.get(id)!).filter(photograph => matches(photograph, words)) }))
    .filter(section => section.shown.length > 0);

  return (
    <PhotographViewer photographs={photographs}>
      <div className="wall-tools">
        <label>
          <span className="sr-only">Search the photographs</span>
          <Search aria-hidden="true" />
          <input type="search" value={query} placeholder="Search the photographs" onChange={event => { setQuery(event.target.value); setOnlyStarred(false); }} />
        </label>
        {favourites.length > 0 && (
          <button type="button" aria-pressed={showStarred} onClick={() => setOnlyStarred(!onlyStarred)}>
            <Star aria-hidden="true" fill={showStarred ? "currentColor" : "none"} /> Your starred ones ({favourites.length})
          </button>
        )}
      </div>

      {showStarred ? (
        <section className="wall-section" aria-labelledby="starred">
          <h2 id="starred">Your starred ones</h2>
          <p>Kept on this device only.</p>
          <ul className="wall-starred">
            {favourites.map(({ photograph, picture }) => (
              <li key={photograph.id + picture.id}>
                <OpenPicture photograph={photograph.id} picture={picture.key} label={`${picture.name}. ${photograph.title}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={picture.src} alt="" width={picture.width} height={picture.height} loading="lazy" decoding="async" />
                </OpenPicture>
                <p><strong>{picture.name}</strong> {picture.label}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : found.length === 0 ? (
        <p className="wall-none" role="status">No photograph matches &ldquo;{query}&rdquo;.</p>
      ) : found.map(section => (
        <section key={section.id} className="wall-section" aria-labelledby={section.id}>
          <h2 id={section.id}>{section.title}</h2>
          <p>{section.words}</p>
          <ul className="wall">
            {section.shown.map(photograph => {
              const [original] = photograph.pictures;
              const first = section === found[0];
              return (
                <li key={photograph.id} data-wide={(original.width || 0) > (original.height || 0) || undefined}>
                  <OpenPicture photograph={photograph.id} className="plate" label={`Open full screen: ${photograph.title}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={original.src}
                      srcSet={original.srcSet}
                      sizes="(min-width: 900px) 36rem, 92vw"
                      width={original.width}
                      height={original.height}
                      alt=""
                      loading={first ? "eager" : "lazy"}
                      fetchPriority={first ? "high" : undefined}
                      decoding="async"
                    />
                    {versionsOf(photograph) > 0 && <span>{versionsOf(photograph)} {versionsOf(photograph) === 1 ? "version" : "versions"}</span>}
                  </OpenPicture>
                  <h3>{photograph.heading}</h3>
                  <p>{photograph.line}</p>
                  <VersionStrip photograph={photograph} />
                  <p className="wall-links">
                    <Link className="link" href={`/remember?photo=${photograph.id}`}>{photograph.printed ? "Add what you know" : "I know someone here"}</Link>
                    <Link className="link" href={`/gallery/${photograph.id}`}>About this photograph</Link>
                  </p>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </PhotographViewer>
  );
}
