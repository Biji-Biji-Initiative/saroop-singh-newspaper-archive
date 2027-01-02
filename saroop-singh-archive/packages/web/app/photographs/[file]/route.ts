import { readFile } from "node:fs/promises";
import path from "node:path";
import { and, eq, inArray, isNotNull } from "drizzle-orm";
import { getDb } from "@/db";
import { archiveImages, restorationRuns } from "@/db/schema";
import { photographForDisplayFile } from "@/lib/photograph-display";
import { versionForDisplayFile } from "@/lib/photograph-versions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function photographIsPublic(sha256: string) {
  const [published] = await getDb()
    .select({ id: archiveImages.id })
    .from(archiveImages)
    .where(
      and(
        eq(archiveImages.originalSha256, sha256),
        eq(archiveImages.status, "published"),
        isNotNull(archiveImages.publishedAt),
      ),
    )
    .limit(1);
  return Boolean(published);
}

async function versionIsPublic(sha256: string) {
  const [published] = await getDb()
    .select({ id: restorationRuns.id })
    .from(restorationRuns)
    .innerJoin(archiveImages, eq(restorationRuns.imageId, archiveImages.id))
    .where(
      and(
        eq(restorationRuns.outputSha256, sha256),
        eq(restorationRuns.status, "ready"),
        inArray(restorationRuns.reviewStatus, ["approved", "recovered-historical"]),
        eq(restorationRuns.galleryVisibility, "visible"),
        isNotNull(restorationRuns.publishedAt),
        eq(archiveImages.status, "published"),
        isNotNull(archiveImages.publishedAt),
      ),
    )
    .limit(1);
  return Boolean(published);
}

/**
 * Web-sized copies follow the same rule as the full-size files: a photograph's are
 * served only while it is published, and a version's only while the family shows it.
 */
export async function GET(_request: Request, context: { params: Promise<{ file: string }> }) {
  const { file } = await context.params;
  const photograph = photographForDisplayFile(file);
  const version = photograph ? null : versionForDisplayFile(file);
  const isPublic = photograph ? await photographIsPublic(photograph) : version ? await versionIsPublic(version) : false;
  if (!isPublic) return new Response("Not found", { status: 404 });
  const bytes = await readFile(path.join(process.cwd(), "content/photographs", file));
  return new Response(new Uint8Array(bytes), {
    headers: {
      "content-type": "image/webp",
      "cache-control": "public, max-age=86400",
      "x-content-type-options": "nosniff",
    },
  });
}
