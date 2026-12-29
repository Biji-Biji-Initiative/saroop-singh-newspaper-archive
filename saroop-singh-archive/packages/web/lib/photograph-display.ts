import photographs from "@/content/photographs.json";

export type DisplaySize = { src: string; width: number; height: number };

/**
 * How wide a photograph is drawn, for the browser's choice of copy. A phone is told a
 * little less than the truth: twice the screen's own pixels looks the same as three
 * times, and it halves the wait on a slow connection. Full screen loads the largest.
 */
export const PHOTOGRAPH_WIDTH = "(min-width: 900px) 40rem, 66vw";

/** The same for two photographs side by side on a phone. */
export const PHOTOGRAPH_PAIR_WIDTH = "(min-width: 900px) 40rem, 40vw";

const displayBySha = new Map(
  photographs.map(photograph => [photograph.original.sha256, photograph.display as DisplaySize[]]),
);

/**
 * Web-sized copies of the photographs already on the site. The source file is
 * never touched: these are smaller copies, matched to it by checksum, so a page
 * does not have to send a phone the full scan.
 */
export function displaySizes(sha256: string | null | undefined): DisplaySize[] | null {
  return (sha256 && displayBySha.get(sha256)) || null;
}

/** The clipping a photograph was printed in, for the two that came from newspapers. */
export function clippingOf(sha256: string | null | undefined): string | null {
  const photograph = photographs.find(item => item.original.sha256 === sha256);
  return (photograph && "clipping" in photograph && photograph.clipping) || null;
}

const shaByDisplayFile = new Map(
  photographs.flatMap(photograph =>
    photograph.display.map(size => [size.src.replace("/photographs/", ""), photograph.original.sha256] as const),
  ),
);

/** The checksum of the photograph a web-sized file was made from, or null when the name is not one of ours. */
export function photographForDisplayFile(file: string): string | null {
  return shaByDisplayFile.get(file) || null;
}

export function displayUrl(record: { originalImageUrl: string; original: { sha256?: string | null } }, minimumWidth = 960): string {
  const sizes = displaySizes(record.original.sha256);
  if (!sizes) return record.originalImageUrl;
  return (sizes.find(size => size.width >= minimumWidth) || sizes[sizes.length - 1]).src;
}
