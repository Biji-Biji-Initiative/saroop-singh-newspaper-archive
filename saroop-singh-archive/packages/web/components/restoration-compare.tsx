"use client";

import { useState } from "react";

type Props = { originalUrl: string; studyUrl: string; title: string; studyLabel?: string; sourceLabel?: string; className?: string };

/** One picture laid over the other. Slide across it, or use the buttons, to see what the program changed. */
export function RestorationCompare({ originalUrl, studyUrl, title, studyLabel = "AI version", sourceLabel = "The original", className = "" }: Props) {
  const [position, setPosition] = useState(50);
  const views = [[0, sourceLabel], [50, "Half and half"], [100, studyLabel]] as const;
  return (
    <div className={className}>
      <div className="relative aspect-[4/3] touch-pan-y overflow-hidden bg-ink focus-within:outline-4 focus-within:outline-offset-4 focus-within:outline-marker">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={originalUrl} loading="lazy" decoding="async" alt={`${title}: ${sourceLabel.toLowerCase()}`} className="absolute inset-0 size-full select-none object-contain" draggable={false} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={studyUrl} loading="lazy" decoding="async" alt={`${title}: ${studyLabel}`} className="absolute inset-0 size-full select-none object-contain" style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }} draggable={false} />
        {position > 3 && <span className="gothic pointer-events-none absolute left-0 top-0 bg-marker px-3 py-1 text-lg text-ink">{studyLabel}</span>}
        {position < 97 && <span className="gothic pointer-events-none absolute right-0 top-0 bg-sheet px-3 py-1 text-lg text-ink">{sourceLabel}</span>}
        {position > 0 && position < 100 && (
          <span className="pointer-events-none absolute inset-y-0 w-1 -translate-x-1/2 bg-marker" style={{ left: `${position}%` }}>
            <span className="absolute left-1/2 top-1/2 size-9 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-ink bg-marker" />
          </span>
        )}
        <input
          aria-label={`How much of the ${studyLabel} to show over ${sourceLabel.toLowerCase()}`}
          type="range"
          min="0"
          max="100"
          value={position}
          onChange={event => setPosition(Number(event.target.value))}
          className="absolute inset-0 size-full cursor-ew-resize opacity-0"
        />
      </div>
      <div role="group" aria-label="What to show" className="mt-3 flex flex-wrap">
        {views.map(([value, label]) => {
          const on = value === 50 ? position > 0 && position < 100 : position === value;
          return (
            <button key={label} type="button" aria-pressed={on} onClick={() => setPosition(value)} className={`gothic -ml-0.5 min-h-12 cursor-pointer border-2 border-ink px-4 text-xl first:ml-0 ${on ? "bg-ink text-sheet" : "bg-sheet text-ink"}`}>
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
