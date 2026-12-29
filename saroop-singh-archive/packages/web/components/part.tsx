import type { ReactNode } from "react";

/** One part of a page of plain reading. On a wide screen its heading stands beside it, as the years do in his story. */
export function Part({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="border-t-[3px] border-ink pt-5 min-[900px]:grid min-[900px]:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] min-[900px]:gap-14">
      <h2 id={id} className="headline mb-4 text-4xl sm:text-5xl">{title}</h2>
      <div className="max-w-[42rem] space-y-4">{children}</div>
    </section>
  );
}
