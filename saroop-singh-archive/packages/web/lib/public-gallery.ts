import { and, asc, desc, eq, inArray, isNotNull } from "drizzle-orm";
import { getDb } from "@/db";
import { revalidatePath } from "next/cache";
import { archiveImages, restorationRuns } from "@/db/schema";
import bundledPhotographs from "@/content/photographs.json";
import { displaySizes, type DisplaySize } from "@/lib/photograph-display";
import { cataloguedVersion, cataloguedVersionsOf, versionLabel } from "@/lib/photograph-versions";
import {
  loadPublishedIdentityTags,
  publicPeopleLabel,
  type PublicIdentityTag,
} from "@/lib/public-identifications";

export type PublicGalleryStudy = {
  id: string;
  type: string;
  /** The small true label: what this picture is, beside its name. */
  label: string;
  url: string;
  display: DisplaySize[] | null;
  provenance: "recorded" | "recovered-historical";
  provider: string;
  model: string;
  recipe: string;
  interventionClass: string;
  promptVersion: string;
  createdAt: string;
  reviewedAt: string | null;
  outputSha256: string | null;
  /** One to five, given by the family in their studio. */
  familyRating: number | null;
};

export type PublicGalleryRecord = {
  id: string;
  title: string;
  date?: string;
  familyMember?: string;
  description: string;
  rights: string;
  sourceProvenance: string;
  originalImageUrl: string;
  original: {
    filename: string;
    bytes: number;
    mimeType: string;
    sha256?: string | null;
    width?: number | null;
    height?: number | null;
  };
  dateConfidence: string;
  tags: string[];
  submittedAt: string;
  studies: PublicGalleryStudy[];
  identityTags: PublicIdentityTag[];
  hasIiifManifest: boolean;
  display: DisplaySize[] | null;
};

/**
 * Pages are prepared while the image is built, where the archive volume does not
 * exist. The photographs already published are listed in the repository so those
 * pages are complete from the first visit; the running site refreshes them from
 * the database.
 */
function bundledRecords(): PublicGalleryRecord[] {
  return bundledPhotographs.map(photograph => ({
    ...photograph,
    studies: cataloguedVersionsOf(photograph.id).map(version => ({
      id: version.id,
      type: version.name,
      label: versionLabel(version.sha256),
      url: version.display[version.display.length - 1].src,
      display: version.display,
      provenance: "recovered-historical",
      provider: "",
      model: "",
      recipe: "",
      interventionClass: "historical-study",
      promptVersion: "",
      createdAt: "",
      reviewedAt: null,
      outputSha256: version.sha256,
      familyRating: null,
    })),
    identityTags: [],
    hasIiifManifest: true,
  }));
}

function mediaUrl(key: string) {
  return `/api/media/${encodeURIComponent(key)}`;
}

function parseTags(value: string): string[] {
  const parsed: unknown = JSON.parse(value);
  if (!Array.isArray(parsed) || parsed.some(tag => typeof tag !== "string")) {
    throw new Error("Archive image tags are invalid.");
  }
  return parsed;
}

/** Public labels describe the visible intent without leaking private family notes. */
export function publicStudyLabel(recipe: string, provenance: PublicGalleryStudy["provenance"]) {
  if (provenance === "recovered-historical") {
    const historicalIntent = recipe.replace(/^historical-/, "").replace(/([A-Z])/g, " $1").trim();
    return historicalIntent
      ? `Recovered · ${historicalIntent.replace(/^./, value => value.toUpperCase())}`
      : "Recovered historical variation";
  }
  switch (recipe) {
    case "conservative":
      return "Clean & preserve";
    case "structural":
      return "Damage repair";
    case "colourResearch":
      return "Colour interpretation";
    case "clarity":
      return "Clarity study";
    default:
      return "Approved restoration study";
  }
}

/**
 * The public gallery has one authority: published archive records and their
 * explicitly published derivatives in the persistent archive. Recovered
 * historical variations have their own explicit state: they are visible for
 * comparison, but never represented as reviewed modern restorations.
 */
/**
 * Reading pages are prepared in advance. Every change to what the public may see
 * drops them at once, so a withdrawn photograph or name is gone on the next visit
 * rather than when the hour is up.
 */
export function refreshPublicPages(): void {
  revalidatePath("/", "layout");
}

export async function listPublicGalleryRecords(): Promise<PublicGalleryRecord[]> {
  if (process.env.NEXT_PHASE === "phase-production-build") return bundledRecords();
  const db = getDb();
  const images = await db
    .select()
    .from(archiveImages)
    .where(and(eq(archiveImages.status, "published"), isNotNull(archiveImages.publishedAt)))
    .orderBy(desc(archiveImages.publishedAt), desc(archiveImages.createdAt));
  if (!images.length) return [];

  const imageIds = images.map(image => image.id);
  const [runs, identityTags] = await Promise.all([
    db
      .select()
      .from(restorationRuns)
      .where(
        and(
          inArray(restorationRuns.imageId, imageIds),
          eq(restorationRuns.status, "ready"),
          inArray(restorationRuns.reviewStatus, ["approved", "recovered-historical"]),
          eq(restorationRuns.galleryVisibility, "visible"),
          isNotNull(restorationRuns.outputKey),
          isNotNull(restorationRuns.publishedAt),
        ),
      )
      .orderBy(asc(restorationRuns.createdAt), asc(restorationRuns.id)),
    loadPublishedIdentityTags(imageIds),
  ]);
  const identitiesBySubject = new Map<string, PublicIdentityTag[]>();
  for (const identity of identityTags) {
    const current = identitiesBySubject.get(identity.subjectId) || [];
    current.push(identity);
    identitiesBySubject.set(identity.subjectId, current);
  }

  const runsByImage = new Map<string, typeof runs>();
  for (const run of runs) {
    const current = runsByImage.get(run.imageId) || [];
    current.push(run);
    runsByImage.set(run.imageId, current);
  }

  return images.map(image => {
    const identityTagsForImage = identitiesBySubject.get(image.id) || [];
    const studies = (runsByImage.get(image.id) || [])
      .sort((left, right) => {
        const leftRank = left.galleryRank ?? Number.MAX_SAFE_INTEGER;
        const rightRank = right.galleryRank ?? Number.MAX_SAFE_INTEGER;
        return leftRank - rightRank || left.createdAt.localeCompare(right.createdAt) || left.id.localeCompare(right.id);
      })
      .map(run => {
        const provenance: PublicGalleryStudy["provenance"] = run.reviewStatus === "recovered-historical"
          ? "recovered-historical"
          : "recorded";
        return {
          id: run.id,
          type: cataloguedVersion(run.outputSha256)?.name || publicStudyLabel(run.recipe, provenance),
          label: versionLabel(run.outputSha256),
          url: mediaUrl(run.outputKey!),
          display: cataloguedVersion(run.outputSha256)?.display || null,
          provenance,
          provider: run.provider,
          model: run.model,
          recipe: run.recipe,
          interventionClass: run.interventionClass,
          promptVersion: run.promptVersion,
          createdAt: run.createdAt,
          reviewedAt: run.reviewedAt,
          outputSha256: run.outputSha256,
          familyRating: run.familyRating,
        };
      });
    return {
      id: image.id,
      title: image.title,
      date: image.estimatedDate || undefined,
      familyMember: publicPeopleLabel(image.people, identityTagsForImage),
      description: image.description,
      rights: image.rights,
      sourceProvenance: image.sourceProvenance,
      originalImageUrl: mediaUrl(image.originalKey),
      original: {
        filename: image.originalName,
        bytes: image.originalBytes,
        mimeType: image.originalType,
        sha256: image.originalSha256,
        width: image.originalWidth,
        height: image.originalHeight,
      },
      dateConfidence: image.dateConfidence,
      tags: parseTags(image.tags),
      submittedAt: image.publishedAt!,
      studies,
      identityTags: identityTagsForImage,
      hasIiifManifest: image.originalWidth !== null && image.originalHeight !== null,
      display: displaySizes(image.originalSha256),
    };
  });
}

export async function getPublicGalleryRecord(id: string): Promise<PublicGalleryRecord | null> {
  const records = await listPublicGalleryRecords();
  return records.find(record => record.id === id) || null;
}
