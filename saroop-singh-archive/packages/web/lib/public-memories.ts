import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { memorySubmissions } from "@/db/schema";

/** What the sender chose on the form. Anything sent before that choice existed stays "private-review". */
export const MAY_PUBLISH = "may-publish";

/** The sender said yes to their name and to how they knew him. "named" is the name alone, from before that was asked. */
export const INTRODUCED = "introduced";

type Submission = Pick<typeof memorySubmissions.$inferSelect, "kind" | "story" | "consentScope" | "attribution" | "assetKey">;

/** Typed words and a recorded voice can go on the site, and only when the person who sent them said yes to that. */
export function mayGoPublic(memory: Submission): boolean {
  if (memory.consentScope !== MAY_PUBLISH || memory.attribution === "private") return false;
  return memory.kind === "voice" ? Boolean(memory.assetKey) : memory.kind === "story" && Boolean(memory.story.trim());
}

export type PublicMemory = { id: string; words: string; from: string; relation: string; year: string; voice: string | null };

/** How many more memories the film shows before it sends people to the rest. */
const OTHERS_IN_THE_FILM = 4;

/** One memory has a scene of its own: the first voice the family was sent, or else the first words. The newest others share one. */
export function forTheFilm<Item extends { voice: string | null }>(newestFirst: Item[]): { own?: Item; others: Item[] } {
  const own = newestFirst.findLast(memory => memory.voice) || newestFirst.at(-1);
  return { own, others: newestFirst.filter(memory => memory !== own).slice(0, OTHERS_IN_THE_FILM) };
}

/** Where a memory can be seen once the family has approved it. */
export function whereShown(memories: PublicMemory[], id: string): string {
  const { own, others } = forTheFilm(memories);
  return own?.id === id ? "/#their-words" : others.some(memory => memory.id === id) ? "/#remembered" : "/remember#remembered";
}

/** The memories the family has put on the site. Never a contact detail, a photograph, or a name or relationship nobody agreed to. */
export async function listPublicMemories(): Promise<PublicMemory[]> {
  // The image is built without the archive volume; the running site fills this in.
  if (process.env.NEXT_PHASE === "phase-production-build") return [];
  const rows = await getDb()
    .select({
      id: memorySubmissions.id,
      kind: memorySubmissions.kind,
      story: memorySubmissions.story,
      consentScope: memorySubmissions.consentScope,
      attribution: memorySubmissions.attribution,
      assetKey: memorySubmissions.assetKey,
      name: memorySubmissions.claimantName,
      relation: memorySubmissions.claimantRelationship,
      createdAt: memorySubmissions.createdAt,
    })
    .from(memorySubmissions)
    .where(and(eq(memorySubmissions.status, "published"), eq(memorySubmissions.consentScope, MAY_PUBLISH)))
    .orderBy(desc(memorySubmissions.reviewedAt));
  return rows.filter(mayGoPublic).map(row => ({
    id: row.id,
    words: row.story.trim(),
    from: ["named", INTRODUCED].includes(row.attribution) ? row.name : "",
    relation: (row.attribution === INTRODUCED && row.relation?.trim()) || "",
    year: row.createdAt.slice(0, 4),
    voice: row.kind === "voice" ? `/api/memories/voice/${row.id}` : null,
  }));
}
