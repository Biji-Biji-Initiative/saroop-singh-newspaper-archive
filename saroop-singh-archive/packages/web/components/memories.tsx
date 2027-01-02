import { Voice } from "@/components/family-words";
import type { PublicMemory } from "@/lib/public-memories";

/** What people told the family, in their own words or their own voice. */
export function Memories({ memories, short = false }: { memories: PublicMemory[]; short?: boolean }) {
  return (
    <ul className="mt-8 grid max-w-[80rem] gap-x-14 gap-y-10 min-[900px]:grid-cols-2">
      {memories.map(memory => (
        <li key={memory.id} className="border-l-[6px] border-marker pl-5">
          {memory.voice && <Voice src={memory.voice} from={memory.from} />}
          {memory.words && <blockquote className={`whitespace-pre-line text-xl [overflow-wrap:anywhere] ${memory.voice ? "mt-4" : ""} ${short ? "line-clamp-[9]" : ""}`}>{memory.words}</blockquote>}
          <p className="gothic mt-3 text-xl">{memory.from || "Sent without a name"}{memory.relation && `, ${memory.relation}`}, {memory.year}</p>
        </li>
      ))}
    </ul>
  );
}
