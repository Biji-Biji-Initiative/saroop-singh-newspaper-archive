"use client";

import { useEffect, useState } from "react";
import { buildRestorationPrompt, hasKnownChildren, RESTORATION_MODELS, type RestorationRecipe } from "@/lib/restoration-contract";

const PROGRAM = "gpt-image-2.6-sunburst" as const;

/** The family's four recipes. Exactly what each may and may not do stands in lib/restoration-contract.ts. */
export const recipes: { id: RestorationRecipe; name: string; made: string; note: string }[] = [
  { id: "conservative", name: "Clean it", made: "Cleaned", note: "Takes off dust and light scratches, and brings back faded greys." },
  { id: "structural", name: "Repair the damage", made: "Repaired", note: "Fills in tears, creases and missing paper. What it fills in is a guess." },
  { id: "clarity", name: "Make it clearer", made: "Made clearer", note: "Lifts haze and flat greys. It draws no new detail." },
  { id: "colourResearch", name: "Explore colour", made: "Coloured", note: "Every colour is a guess. Nobody knows the real ones." },
];

type Making = { id: string; status: string; error?: string | null };
type Subject = { id: string; title: string; picture: string; originalSha256?: string; runs: Making[] };

const pause = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/** A connection can be cut while the picture is still being made, so the archive is asked whether it arrived. */
async function arrived(photograph: Subject): Promise<string> {
  const before = new Set(photograph.runs.map(run => run.id));
  for (let asked = 0; asked < 40; asked += 1) {
    await pause(6000);
    const answer = await fetch("/api/studio/images").then(response => (response.ok ? response.json() : null)).catch(() => null) as { images?: Subject[] } | null;
    const made = answer?.images?.find(item => item.id === photograph.id)?.runs.find(run => !before.has(run.id));
    if (made?.status === "ready") return made.id;
    if (made?.status === "failed") throw new Error("This one didn't work, and nothing was changed. Please try again.");
    if (answer && !made) break;
  }
  throw new Error("The connection broke before the picture was ready. Open this page again in a few minutes to see whether it arrived.");
}

/** Makes a new version of one photograph for the family. Nobody else sees it until they put it on the site. */
export function FamilyStudyMaker({ photograph, wished, canMake, onMade }: {
  photograph: Subject;
  /** What the sender asked for, when there is one. */
  wished?: RestorationRecipe;
  canMake: boolean;
  onMade: (id: string) => Promise<void>;
}) {
  const [recipe, setRecipe] = useState<RestorationRecipe>(wished || "conservative");
  const [facts, setFacts] = useState("");
  const [noChildren, setNoChildren] = useState(false);
  const [seconds, setSeconds] = useState<number | null>(null);
  const [problem, setProblem] = useState("");
  const making = seconds !== null;

  useEffect(() => {
    if (!making) return;
    const clock = window.setInterval(() => setSeconds(now => (now === null ? null : now + 1)), 1000);
    return () => window.clearInterval(clock);
  }, [making]);

  async function make() {
    if (!noChildren) return setProblem("Say first that there is no child in it. Tick the box above.");
    setProblem("");
    setSeconds(0);
    try {
      const response = await fetch("/api/studio/restore", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ imageId: photograph.id, model: PROGRAM, recipe, notes: facts, noChildren }),
      }).catch(() => null);
      const answer = await response?.json().catch(() => null) as { id?: string; error?: string } | null | undefined;
      if (answer?.error) throw new Error(answer.error);
      await onMade(response?.ok && answer?.id ? answer.id : await arrived(photograph));
      setNoChildren(false);
      setFacts("");
    } catch (wrong) {
      setProblem(wrong instanceof Error ? wrong.message : "That didn't work, and nothing was changed.");
    } finally {
      setSeconds(null);
    }
  }

  return (
    <section id="new-render" className="maker mt-12 scroll-mt-4" aria-labelledby="maker-title" aria-busy={making}>
      <div className="maker-picture" data-making={making || undefined}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photograph.picture} alt={photograph.title} decoding="async" />
      </div>
      <div>
        <h3 id="maker-title" className="headline text-4xl sm:text-5xl">Make a new version</h3>
        {hasKnownChildren(photograph.originalSha256) ? (
          <p className="mt-4">There are children in this photograph, so it isn&rsquo;t sent to an AI service. You can still compare the versions made before.</p>
        ) : !canMake ? (
          <p className="mt-4">This is switched off at the moment.</p>
        ) : (
          <>
            <p className="mt-3 text-ash">
              A program guesses at a better picture. The guess is not a photograph, and it can change a face. The original is never touched.
            </p>
            <fieldset className="mt-6" disabled={making}>
              <legend className="sr-only">What the program should do</legend>
              <div className="maker-recipes">
                {recipes.map(option => (
                  <label key={option.id}>
                    <input type="radio" name="recipe" value={option.id} checked={recipe === option.id} onChange={() => setRecipe(option.id)} />
                    <strong>{option.name}</strong>
                    <span>{option.note}</span>
                  </label>
                ))}
              </div>
              <label className="gothic mt-6 block text-xl" htmlFor="facts">Anything it should know (optional)</label>
              <textarea id="facts" rows={2} maxLength={1200} className="field mt-1 resize-y text-ink" value={facts} onChange={event => setFacts(event.target.value)} aria-describedby="facts-hint" />
              <p id="facts-hint" className="mt-1 text-base text-ash">Only what you are sure of, such as &ldquo;keep the writing in the corner&rdquo;.</p>
              <label className="mt-5 flex cursor-pointer items-start gap-3">
                <input type="checkbox" className="mt-1 size-6 shrink-0 accent-gold" checked={noChildren} onChange={event => { setNoChildren(event.target.checked); setProblem(""); }} />
                <span>There is no child in this photograph. If there is, it may not be sent.</span>
              </label>
            </fieldset>
            <button type="button" className="button button-marker mt-6" disabled={making} onClick={make}>{making ? "Making it" : "Make this version"}</button>
            <p role="status" className="mt-3 min-h-7 text-ash">
              {making && `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}. It takes one to two minutes. Please keep this page open.`}
            </p>
            {problem && <p role="alert" className="rounded-lg bg-marker p-4 text-ink">{problem}</p>}
            <p className="mt-3 text-base text-ash">
              This sends a copy to OpenAI, whose program {RESTORATION_MODELS[PROGRAM].label} makes the picture. Nothing goes on the site until you put it there.
            </p>
            <details className="mt-3">
              <summary className="min-h-11 cursor-pointer py-2"><span className="link">Read the exact instructions first</span></summary>
              <p className="mt-2 max-h-80 overflow-auto whitespace-pre-line rounded-lg bg-night p-4 text-base">{buildRestorationPrompt(recipe, facts, RESTORATION_MODELS[PROGRAM].apiModel)}</p>
            </details>
          </>
        )}
      </div>
    </section>
  );
}
