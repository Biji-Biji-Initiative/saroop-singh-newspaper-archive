import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { archiveEvents, archiveImages, restorationRuns } from "@/db/schema";
import { bucket, detectSafeRaster, readSafeRasterDimensions, sha256Hex } from "@/lib/archive-server";
import { requireArchiveAdmin } from "@/lib/archive-auth";
import { cataloguedVersion } from "@/lib/photograph-versions";
import { hasTrustedArchiveOrigin } from "@/lib/request-origin";

export const runtime = "nodejs";

function parsedPhotoAnalysis(value: string | null) {
  if (!value) return null;
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return null;
  }
}

export async function GET() {
  await requireArchiveAdmin("/studio");
  const images = await getDb().select().from(archiveImages).orderBy(desc(archiveImages.createdAt)).limit(100);
  const runs = await getDb().select().from(restorationRuns).orderBy(desc(restorationRuns.createdAt)).limit(300);
  const stored = images.map(image => ({
    ...image,
    photoAnalysis: parsedPhotoAnalysis(image.photoAnalysis),
    tags: JSON.parse(image.tags),
    originalUrl: `/api/media/${encodeURIComponent(image.originalKey)}`,
    publishedUrl: image.publishedKey
      ? `/api/media/${encodeURIComponent(image.publishedKey)}`
      : null,
    runs: runs
      .filter(run => run.imageId === image.id)
      .map(run => ({
        ...run,
        name: cataloguedVersion(run.outputSha256)?.name,
        outputUrl: run.outputKey
          ? `/api/media/${encodeURIComponent(run.outputKey)}`
          : null,
      })),
  }));
  return Response.json({ images: stored });
}

export async function POST(request: Request) {
  if (!hasTrustedArchiveOrigin(request)) {
    return Response.json({ error: "Untrusted request origin." }, { status: 403 });
  }
  const user = await requireArchiveAdmin("/studio");
  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > 53 * 1024 * 1024) return Response.json({ error: "That file is over 50 MB. Choose a smaller copy." }, { status: 413 });
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return Response.json({ error: "Choose a photograph first." }, { status: 400 });
  if (file.size > 50 * 1024 * 1024) return Response.json({ error: "That file is over 50 MB. Choose a smaller copy." }, { status: 413 });
  const bytes = new Uint8Array(await file.arrayBuffer());
  const detected = detectSafeRaster(bytes);
  if (!detected) return Response.json({ error: "That file isn't a JPEG, PNG or WebP picture. Save it as one of those and try again." }, { status: 415 });
  const dimensions = readSafeRasterDimensions(bytes);
  if (!dimensions) return Response.json({ error: "That file looks damaged or cut short. Try another copy." }, { status: 415 });
  if (dimensions.width * dimensions.height > 100_000_000) return Response.json({ error: "That picture is over 100 megapixels. Keep the big one safe and add a smaller copy." }, { status: 413 });
  const originalSha256 = await sha256Hex(bytes);
  const duplicate = await getDb().select({ id: archiveImages.id, title: archiveImages.title }).from(archiveImages).where(eq(archiveImages.originalSha256, originalSha256)).limit(1);
  if (duplicate[0]) return Response.json({ error: `That photograph is already here, as “${duplicate[0].title}”.`, existingId: duplicate[0].id }, { status: 409 });
  const id = crypto.randomUUID();
  const originalKey = `originals/sha256/${originalSha256}.${detected.extension}`;
  await bucket().put(originalKey, bytes, { onlyIf: { etagDoesNotMatch: "*" }, httpMetadata: { contentType: detected.type }, customMetadata: { originalName: file.name, uploadedBy: user.email, sha256: originalSha256 } });
  const title = String(form.get("title") || file.name.replace(/\.[^.]+$/, "") || "Untitled photograph").trim();
  const tags = String(form.get("tags") || "").split(",").map(value => value.trim()).filter(Boolean);
  await getDb().insert(archiveImages).values({ id, title, description: String(form.get("description") || "").trim(), people: String(form.get("people") || "").trim(), estimatedDate: String(form.get("estimatedDate") || "").trim() || null, tags: JSON.stringify(tags), rights: String(form.get("rights") || "Ask the family before using it").trim(), originalKey, originalName: file.name, originalType: detected.type, originalBytes: bytes.byteLength, originalSha256, originalWidth: dimensions.width, originalHeight: dimensions.height, sourceProvenance: "owner-studio-ingest", createdBy: user.email });
  await getDb().insert(archiveEvents).values({ id: crypto.randomUUID(), imageId: id, eventType: "original:ingested", actor: user.email, detail: JSON.stringify({ sha256: originalSha256, bytes: bytes.byteLength, source: "owner-studio" }) });
  return Response.json({ id }, { status: 201 });
}
