import catalogue from "@/content/versions.json";
import type { DisplaySize } from "@/lib/photograph-display";

/**
 * Every version the family has made of its photographs, matched to the full-size file
 * by checksum. The web copies are in the repository, so the prepared pages show all of
 * them from the first visit, and a phone is sent 90 KB instead of 1.6 MB.
 */
export type CataloguedVersion = {
  id: string;
  photograph: string;
  sha256: string;
  name: string;
  tint: string;
  /** What was done: redrawn by an AI program, or only sharpened. */
  how: string;
  /** The instructions it was made with, in content/version-prompts.json. */
  prompt: string | null;
  width: number;
  height: number;
  display: DisplaySize[];
};

const versions: CataloguedVersion[] = catalogue.versions;
const bySha = new Map(versions.map(version => [version.sha256, version]));
const byFile = new Map(
  versions.flatMap(version => version.display.map(size => [size.src.replace("/photographs/", ""), version] as const)),
);

export function cataloguedVersion(sha256: string | null | undefined): CataloguedVersion | null {
  return (sha256 && bySha.get(sha256)) || null;
}

/** The checksum of the version a web-sized file was made from, or null when the name is not one of ours. */
export function versionForDisplayFile(file: string): string | null {
  return byFile.get(file)?.sha256 || null;
}

/** Of the two newspaper pictures, the versions closest to the real photograph, closest first. */
const closest = [
  "560f26bc", "67afb84d", "98b2b1d4", "b64db301", "e811f40f", "45e84e51", "4b4bd1f3", "2f9cec57", "f0c634b5", "d9bd4d6f",
  "c5c564fa", "e28857e4", "6a9cf775", "2ac662a4", "14f52f68", "713e318e", "8b0ae951",
  "5cf423d2", "7589d160", "e5e413ef", "d6e54c47",
];

/** What a program plainly got wrong, said on the picture's label. Nothing is taken away for it. */
const mistakes: Record<string, string> = {
  "2ac662a4": "the leaves are its mistake",
  "713e318e": "the leaves are its mistake",
  "14f52f68": "it wrote the letters twice",
  "8b0ae951": "it changed his face",
  "47e738cd": "it changed the letters",
  c5c564fa: "it changed the letters",
};

/** Where a version stands in its photograph's row: the closest ones first, the others as they came. */
export function closeness(sha256: string | null | undefined): number {
  const place = closest.indexOf((sha256 || "").slice(0, 8));
  return place < 0 ? closest.length : place;
}

export function cataloguedVersionsOf(photograph: string): CataloguedVersion[] {
  return versions
    .filter(version => version.photograph === photograph)
    .sort((left, right) => closeness(left.sha256) - closeness(right.sha256));
}

/** The small true label every version carries wherever it is shown. */
export function versionLabel(sha256: string | null | undefined): string {
  const version = cataloguedVersion(sha256);
  if (!version) return "AI version";
  if (version.how === "sharpened") return `Edited copy, ${version.tint}`;
  const mistake = mistakes[version.sha256.slice(0, 8)];
  return `AI version, ${version.tint}${mistake ? `: ${mistake}` : ""}`;
}

/** One plain sentence or two on how a version came to be. */
export function versionStory(sha256: string | null | undefined, model: string): string {
  const version = cataloguedVersion(sha256);
  switch (version?.how) {
    case "gemini":
      return "Google’s Gemini 2.5 Flash Image made this from the original in August 2025. The face, the clothes, the letters on them and the place behind are the program’s guess.";
    case "gemini-app":
      return "An AI program coloured the original. The mark in the corner is Google Gemini’s. Nobody kept its instructions.";
    case "retouched-colour":
      return "The first colour version, made with AI, with its contrast and sharpness changed afterwards.";
    case "sharpened":
      return "The original with its contrast and sharpness changed. Nothing in it was redrawn.";
    default:
      return `Made by the family with ${model}, from the original. What the program could not see, it guessed.`;
  }
}

/** The largest web copy of a version that only exists as one, for the archive's own file route. */
export function webCopyFor(objectKey: string): string | null {
  const sha256 = objectKey.match(/^recovered-versions\/([a-f0-9]{64})\.webp$/)?.[1];
  return cataloguedVersion(sha256)?.display.at(-1)?.src.replace("/photographs/", "") || null;
}
