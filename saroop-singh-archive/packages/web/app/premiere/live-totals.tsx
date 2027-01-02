"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type Totals = { identifications: number; stories: number; voices: number; photographs: number; updatedAt: string };

const counted = [
  ["identifications", "Names"],
  ["stories", "Stories"],
  ["voices", "Voices"],
  ["photographs", "Photographs"],
] as const;

/** Only a press may fill the screen, so it happens here and lasts into the film. */
export function BeginFilm() {
  const router = useRouter();
  return (
    <button
      type="button"
      className="button button-marker"
      onClick={() => {
        document.documentElement.requestFullscreen?.().catch(() => {});
        router.push("/#play");
      }}
    >
      Begin the film
    </button>
  );
}

/** What the family has been sent so far. It counts up while people in the room are writing. */
export function LiveTotals() {
  const [totals, setTotals] = useState<Totals | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let here = true;
    const ask = async () => {
      try {
        const answer = await fetch("/api/memories/stats", { cache: "no-store" });
        if (!answer.ok) throw new Error(`Totals answered ${answer.status}`);
        const now = (await answer.json()) as Totals;
        if (here) setTotals(now);
        if (here) setFailed(false);
      } catch {
        if (here) setFailed(true);
      }
    };
    void ask();
    const timer = window.setInterval(ask, 30_000);
    return () => {
      here = false;
      window.clearInterval(timer);
    };
  }, []);

  return (
    <section aria-label="Sent to the family so far">
      <dl className="grid grid-cols-2 gap-x-8 gap-y-6 min-[900px]:grid-cols-4">
        {counted.map(([key, label]) => (
          <div key={key} className="flex flex-col-reverse border-t border-gold/30 pt-4">
            <dt className="text-ash">{label}</dt>
            <dd className="font-grand text-7xl leading-none text-gold lining-nums">{totals ? totals[key] : "\u2013"}</dd>
          </div>
        ))}
      </dl>
      <p role="status" className="mt-5 text-base text-ash">
        {failed
          ? "The totals can't be read right now."
          : totals
            ? `Sent to the family so far. Counted at ${new Date(totals.updatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}.`
            : "Counting."}
      </p>
    </section>
  );
}
