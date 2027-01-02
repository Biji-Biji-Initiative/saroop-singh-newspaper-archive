import type { CSSProperties } from "react";
import { PictureViewer, type NameBox } from "@/components/picture-viewer";

/**
 * The whole clipping. The scans were taken from the library's website, so its headings and buttons are
 * left out of view. It opens full screen, and "Find his name" opens it at each line that names him.
 */
export function ScanViewer({ image, width, height, names, parts = [[0, 0, width, height]], alt }: { image: string; width: number; height: number; names?: NameBox[]; parts?: NameBox[]; alt: string }) {
  const widest = Math.max(...parts.map(part => part[2] - part[0]));
  return (
    <PictureViewer src={image} width={width} height={height} names={names} parts={parts} alt={alt} openLabel="Read it full screen" reading>
      {/* Saved in two halves, a clipping is put together again: one under the other on a phone, else side by side. */}
      <span className="flex flex-col items-start gap-3 sm:flex-row">
        {parts.map(([x0, y0, x1, y1]) => (
          <span
            key={x0}
            className="block w-[var(--w)] overflow-hidden border-2 border-ink bg-sheet sm:w-auto sm:flex-[var(--part)_var(--part)_0%]"
            style={{ "--w": `${((x1 - x0) / widest) * 100}%`, "--part": x1 - x0, aspectRatio: `${x1 - x0} / ${y1 - y0}` } as CSSProperties}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={image}
              width={width}
              height={height}
              alt=""
              loading="lazy"
              decoding="async"
              className="block h-auto max-w-none"
              style={{ width: `${(width / (x1 - x0)) * 100}%`, marginLeft: `${(-x0 / (x1 - x0)) * 100}%`, marginTop: `${(-y0 / (x1 - x0)) * 100}%` }}
            />
          </span>
        ))}
      </span>
    </PictureViewer>
  );
}
