import { readFile } from "node:fs/promises";
import path from "node:path";
import { and, eq, isNotNull } from "drizzle-orm";
import { getDb } from "@/db";
import { archiveImages } from "@/db/schema";
import { photographForDisplayFile } from "@/lib/photograph-display";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Web-sized copies follow the same rule as the source files: they are served only
 * while the photograph is published, so withdrawing one also withdraws its copies.
 */
export async function GET(_request: Request, context: { params: Promise<{ file: string }> }) {
  const { file } = await context.params;
  const sha256 = photographForDisplayFile(file);
  if (!sha256) return new Response("Not found", { status: 404 });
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
  if (!published) return new Response("Not found", { status: 404 });
  const bytes = await readFile(path.join(process.cwd(), "content/photographs", file));
  return new Response(new Uint8Array(bytes), {
    headers: {
      "content-type": "image/webp",
      "cache-control": "public, max-age=86400",
      "x-content-type-options": "nosniff",
    },
  });
}
