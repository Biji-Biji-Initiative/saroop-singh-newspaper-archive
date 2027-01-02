import { readFile } from "node:fs/promises";
import path from "node:path";
import { and, eq, inArray, isNotNull, or } from "drizzle-orm";
import { bucket, sendBytes } from "@/lib/archive-server";
import { getDb } from "@/db";
import { archiveImages, restorationRuns } from "@/db/schema";
import { getArchiveUser } from "@/lib/archive-auth";
import { getFamilyWorkspace } from "@/lib/family-workspace";
import { webCopyFor } from "@/lib/photograph-versions";

export const runtime = "nodejs";

export async function GET(request: Request, context: { params: Promise<{ key: string[] }> }) {
  const { key } = await context.params;
  const objectKey = key.join("/");
  const db = getDb();
  const [image] = await db
    .select()
    .from(archiveImages)
    .where(
      or(
        eq(archiveImages.originalKey, objectKey),
        eq(archiveImages.publishedKey, objectKey),
      ),
    )
    .limit(1);
  const [publishedStudy] = await db
    .select({ id: restorationRuns.id })
    .from(restorationRuns)
    .innerJoin(archiveImages, eq(restorationRuns.imageId, archiveImages.id))
    .where(
      and(
        eq(restorationRuns.outputKey, objectKey),
        eq(restorationRuns.status, "ready"),
        inArray(restorationRuns.reviewStatus, ["approved", "recovered-historical"]),
        eq(restorationRuns.galleryVisibility, "visible"),
        isNotNull(restorationRuns.publishedAt),
        eq(archiveImages.status, "published"),
        isNotNull(archiveImages.publishedAt),
      ),
    )
    .limit(1);
  const isPublished = Boolean(
    publishedStudy ||
      (image?.status === "published" &&
        image.originalKey === objectKey),
  );
  const familyWorkspace = isPublished ? null : getFamilyWorkspace();
  const [workspaceStudy] = familyWorkspace
    ? await db
      .select({ id: restorationRuns.id })
      .from(restorationRuns)
      .where(
        and(
          eq(restorationRuns.outputKey, objectKey),
          eq(restorationRuns.status, "ready"),
          eq(restorationRuns.familyWorkspaceHash, familyWorkspace.hash),
        ),
      )
      .limit(1)
    : [];
  const isWorkspaceStudy = Boolean(workspaceStudy);
  if (!isPublished && !isWorkspaceStudy) {
    const user = await getArchiveUser();
    if (!user) return new Response("Not found", { status: 404 });
  }
  // Versions found again in January 2027 are kept with the site, not on the archive disk.
  const webCopy = webCopyFor(objectKey);
  const object = webCopy ? null : await bucket().get(objectKey);
  if (!webCopy && !object) return new Response("Not found", { status: 404 });
  const headers = new Headers();
  if (object) {
    object.writeHttpMetadata(headers);
    headers.set("etag", object.httpEtag);
  } else {
    headers.set("content-type", "image/webp");
  }
  headers.set("cache-control", (isPublished || isWorkspaceStudy) ? "public, max-age=0, must-revalidate" : "private, no-store");
  headers.set("x-content-type-options", "nosniff");
  // A recording is played on the family's page, not saved.
  const recording = headers.get("content-type")?.startsWith("audio/");
  if (!isPublished && !isWorkspaceStudy && !recording) headers.set("content-disposition", `attachment; filename="${(image?.originalName || "archive-original").replace(/["\\\r\n]/g, "-")}"`);
  const body = object
    ? new Uint8Array(await object.arrayBuffer())
    : new Uint8Array(await readFile(path.join(process.cwd(), "content/photographs", webCopy!)));
  return sendBytes(request, body, headers);
}
