import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { memorySubmissions } from "@/db/schema";

/** What the sender chose on the form. Anything sent before that choice existed stays "private-review". */
export const MAY_PUBLISH = "may-publish";

type Submission = Pick<typeof memorySubmissions.$inferSelect, "kind" | "story" | "consentScope" | "attribution">;

/** Only typed words can go on the site, and only when the person who sent them said yes. */
export function mayGoPublic(memory: Submission): boolean {
  return memory.kind === "story" && memory.consentScope === MAY_PUBLISH && memory.attribution !== "private" && Boolean(memory.story.trim());
}

export type PublicMemory = { words: string; from: string; year: string };

/** The memories the family has put on the site. Never a contact detail, a relationship, a file or an unapproved name. */
export async function listPublicMemories(): Promise<PublicMemory[]> {
  // The image is built without the archive volume; the running site fills this in.
  if (process.env.NEXT_PHASE === "phase-production-build") return [];
  const rows = await getDb()
    .select({
      kind: memorySubmissions.kind,
      story: memorySubmissions.story,
      consentScope: memorySubmissions.consentScope,
      attribution: memorySubmissions.attribution,
      name: memorySubmissions.claimantName,
      createdAt: memorySubmissions.createdAt,
    })
    .from(memorySubmissions)
    .where(and(eq(memorySubmissions.status, "published"), eq(memorySubmissions.consentScope, MAY_PUBLISH)))
    .orderBy(desc(memorySubmissions.reviewedAt));
  return rows.filter(mayGoPublic).map(row => ({
    words: row.story.trim(),
    from: row.attribution === "named" ? row.name : "",
    year: row.createdAt.slice(0, 4),
  }));
}
