import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { memorySubmissions } from "@/db/schema";
import { bucket, sendBytes } from "@/lib/archive-server";
import { mayGoPublic } from "@/lib/public-memories";

export const runtime = "nodejs";

/** A voice the sender gave for the site and the family approved. Taken off the site, it is gone from here at once. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [memory] = await getDb()
    .select()
    .from(memorySubmissions)
    .where(and(eq(memorySubmissions.id, id), eq(memorySubmissions.kind, "voice"), eq(memorySubmissions.status, "published")))
    .limit(1);
  const recording = memory?.assetKey && mayGoPublic(memory) ? await bucket().get(memory.assetKey) : null;
  if (!recording) return new Response("Not found", { status: 404, headers: { "cache-control": "no-store" } });
  const headers = new Headers({ "cache-control": "public, no-cache", "x-content-type-options": "nosniff" });
  recording.writeHttpMetadata(headers);
  headers.set("etag", recording.httpEtag);
  return sendBytes(request, new Uint8Array(await recording.arrayBuffer()), headers);
}
