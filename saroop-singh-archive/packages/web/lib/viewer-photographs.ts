import { clippingOf, displaySizes, headingOf, namesOf, plainTitle, severalPeople, whichIsHe, writtenAbout, type DisplaySize } from "@/lib/photograph-display";
import { cataloguedVersion, versionStory } from "@/lib/photograph-versions";
import { hasKnownChildren } from "@/lib/restoration-contract";
import type { PublicGalleryRecord } from "@/lib/public-gallery";

/** One picture in a photograph's column: the original first, then every version made of it. */
export type ViewerPicture = {
  id: string;
  /** How the address names it: "original", or the start of the version's checksum. */
  key: string;
  name: string;
  label: string;
  story: string;
  instructions: string | null;
  thumb: string;
  src: string;
  srcSet?: string;
  width: number;
  height: number;
  download: string;
};

export type ViewerPhotograph = {
  id: string;
  title: string;
  heading: string;
  line: string;
  printed: boolean;
  unnamed: boolean;
  /** Whether the signed-in family may have an AI version made of it. */
  mayMake: boolean;
  clipping: string | null;
  tags: string[];
  pictures: ViewerPicture[];
};

function files(sizes: DisplaySize[] | null, fallback: string) {
  if (!sizes?.length) return { thumb: fallback, src: fallback };
  return {
    thumb: sizes[0].src,
    src: sizes[sizes.length - 1].src,
    srcSet: sizes.slice(1).map(size => `${size.src} ${size.width}w`).join(", ") || undefined,
  };
}

export function isPrinted(record: Pick<PublicGalleryRecord, "sourceProvenance">): boolean {
  return /newspaper|straits times/i.test(record.sourceProvenance);
}

function lineFor(record: PublicGalleryRecord): string {
  if (isPrinted(record)) {
    const printed = record.date === "Publication date not visible" ? "No date on the clipping" : `Printed ${record.date}`;
    return [whichIsHe(record.original.sha256), printed].filter(Boolean).join(" ");
  }
  const written = writtenAbout(record);
  const names = (written.people || namesOf(record)).replace(/\.$/, "");
  const people = names && `${severalPeople(record) && !written.people ? "Named so far" : "Named by the family"}: ${names}.`;
  return [people, written.date && `${written.date.replace(/\.$/, "")}.`].filter(Boolean).join(" ") || plainTitle(record);
}

/**
 * The order a visitor meets them in, on the page and when swiping: his two newspaper
 * pictures, then the faces that are easiest to name. A crop follows the real photographs
 * and the crowds come last.
 */
export function inViewingOrder(records: PublicGalleryRecord[]): PublicGalleryRecord[] {
  const place = (record: PublicGalleryRecord) => {
    if (isPrinted(record)) return 0;
    if (writtenAbout(record).people || (namesOf(record) && !severalPeople(record))) return 1;
    if (/group/i.test(record.title)) return 4;
    return record.sourceProvenance.startsWith("derived crop") ? 3 : 2;
  };
  return [...records].sort((left, right) => place(left) - place(right));
}

/** What the full-screen viewer needs of a photograph, and nothing else. */
export function forViewer(record: PublicGalleryRecord): ViewerPhotograph {
  const sizes = displaySizes(record.original.sha256);
  const largest = sizes?.[sizes.length - 1];
  const printed = isPrinted(record);
  const width = largest?.width || record.original.width || 1200;
  const height = largest?.height || record.original.height || 900;
  return {
    id: record.id,
    title: record.title,
    heading: headingOf(record),
    line: lineFor(record),
    printed,
    unnamed: !printed && !namesOf(record) && !writtenAbout(record).people,
    mayMake: !hasKnownChildren(record.original.sha256),
    clipping: clippingOf(record.original.sha256),
    tags: record.tags,
    pictures: [
      {
        id: "original",
        key: "original",
        name: "The photograph",
        label: printed ? "From the newspaper" : record.sourceProvenance.startsWith("derived crop") ? "Cut from a larger photograph" : "The family’s photograph",
        story: "This is the real one. Nothing in it has been redrawn.",
        instructions: null,
        ...files(sizes, record.originalImageUrl),
        width,
        height,
        download: record.originalImageUrl,
      },
      ...record.studies.map(study => {
        const version = cataloguedVersion(study.outputSha256);
        return {
          id: study.id,
          key: study.outputSha256?.slice(0, 8) || study.id,
          name: study.type,
          label: study.label,
          story: versionStory(study.outputSha256, study.model),
          instructions: version?.prompt || null,
          ...files(study.display, study.url),
          width: version?.width || width,
          height: version?.height || height,
          download: study.url,
        };
      }),
    ],
  };
}
