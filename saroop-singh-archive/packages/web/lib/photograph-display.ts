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

type Catalogued = { title: string; original: { sha256?: string | null }; identityTags: { name: string }[] };

/**
 * What a visitor reads with a photograph: what we know, or the question we would ask
 * somebody who was there. The catalogue's own title stays as the picture's description.
 */
export function headingOf(record: Catalogued): string {
  const photograph = photographs.find(item => item.original.sha256 === record.original.sha256);
  if (photograph && "heading" in photograph && photograph.heading) return photograph.heading;
  if (!/unidentified|family group portrait/i.test(record.title)) return record.title.replace(" — ", ", ");
  if (severalPeople(record)) return "Who are they?";
  return namesOf(record) || (/\bman\b/i.test(record.title) ? "Who is he?" : "Who is this?");
}

/** The title for somebody who may be looking at their own people: under "Who are they?" nobody has to be called unidentified. */
export function plainTitle(record: { title: string }): string {
  return record.title.replace(/\ban unidentified\b/i, "a");
}

/** One name settles a portrait of one person. In a couple or a group there is still somebody to ask about. */
export function severalPeople(record: { title: string }): boolean {
  return /group|couple|family|friends|team/i.test(record.title);
}

/** The names the family has put on the photograph. */
export function namesOf(record: Pick<Catalogued, "identityTags">): string {
  return [...new Set(record.identityTags.map(tag => tag.name.trim()))].join(", ");
}

/** Which of the people in a newspaper photograph is Saroop Singh, when there is more than one. */
export function whichIsHe(sha256: string | null | undefined): string {
  const photograph = photographs.find(item => item.original.sha256 === sha256);
  return (photograph && "who" in photograph && photograph.who) || "";
}

/**
 * What the family has written about a photograph since it was catalogued. The
 * catalogue's own "not known" wording does not count.
 */
export function writtenAbout(record: { date?: string; familyMember?: string; description: string; original: { sha256?: string | null }; identityTags: { name: string }[] }) {
  const catalogued = photographs.find(item => item.original.sha256 === record.original.sha256);
  const added = (now?: string, before?: string) => (now?.trim() && now.trim() !== before?.trim() ? now.trim() : "");
  return {
    // Names put on the photograph itself are not a caption for the whole of it.
    people: record.familyMember === namesOf(record) ? "" : added(record.familyMember, catalogued?.familyMember),
    date: added(record.date, catalogued?.date),
    story: added(record.description, catalogued?.description),
  };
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
