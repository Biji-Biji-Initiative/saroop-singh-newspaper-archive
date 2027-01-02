import { OpenPicture } from "@/components/photograph-viewer";
import type { ViewerPhotograph } from "@/lib/viewer-photographs";

/** The photograph itself and every version of it in one row, each with its name and what it is. */
export function VersionStrip({ photograph }: { photograph: ViewerPhotograph }) {
  if (photograph.pictures.length < 2) return null;
  return (
    <ul className="versions" aria-label="The photograph and its versions">
      {photograph.pictures.map(picture => (
        <li key={picture.id}>
          <OpenPicture photograph={photograph.id} picture={picture.key} label={`${picture.name}. ${picture.label}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={picture.thumb} alt="" width={160} height={Math.round((160 * picture.height) / picture.width)} loading="lazy" decoding="async" />
            <span>{picture.name}</span>
            <small>{picture.label}</small>
          </OpenPicture>
        </li>
      ))}
    </ul>
  );
}
