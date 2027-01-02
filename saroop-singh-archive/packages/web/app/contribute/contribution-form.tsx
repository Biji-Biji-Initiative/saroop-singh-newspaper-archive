"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";

type Chosen = { id: string; file: File; url: string };
type Batch = { receiptToken: string; uploadToken: string };
type Outcome = { received: number; refused: string[]; receiptUrl: string | null };

const MOST = 12;
const LARGEST = 25 * 1024 * 1024;

const intents = [
  ["clean-preserve", "Clean and preserve", "Dust, scratches and fading only"],
  ["repair-damage", "Repair damage", "Tears and missing paper too"],
  ["explore-colour", "Explore colour", "A guess at the colours, and labelled as one"],
] as const;

const secret = () => `${crypto.randomUUID()}${crypto.randomUUID().replaceAll("-", "")}`;
const count = (number: number) => (number === 1 ? "1 photograph" : `${number} photographs`);

export function ContributionForm() {
  const [chosen, setChosen] = useState<Chosen[]>([]);
  const [problem, setProblem] = useState("");
  const [mayUseAi, setMayUseAi] = useState(false);
  const [sending, setSending] = useState(0);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [over, setOver] = useState(false);
  // One visit is one parcel: sending the rest again after a lost connection doesn't make a second one.
  const batch = useRef<Batch | null>(null);
  const urls = useRef(new Set<string>());
  const answer = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const made = urls.current;
    return () => made.forEach(url => URL.revokeObjectURL(url));
  }, []);
  useEffect(() => {
    if (!outcome) return;
    answer.current?.focus({ preventScroll: true });
    answer.current?.closest("section")?.scrollIntoView();
  }, [outcome]);

  function add(files: File[]) {
    const said: string[] = [];
    const right = files.filter(file => /^image\/(jpeg|png|webp)$/.test(file.type));
    if (right.length < files.length) said.push("This page opens JPEG, PNG and WebP pictures. A screenshot of any other picture works too.");
    const small = right.filter(file => file.size <= LARGEST);
    if (small.length < right.length) said.push("The largest picture it can take is 25 MB.");
    const room = MOST - chosen.length;
    if (small.length > room) said.push("Twelve is the most at once. Send these first, then the rest.");
    setProblem(said.join(" "));
    setChosen([
      ...chosen,
      ...small.slice(0, room).map(file => {
        const url = URL.createObjectURL(file);
        urls.current.add(url);
        return { id: crypto.randomUUID(), file, url };
      }),
    ]);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const typed = new FormData(event.currentTarget);
    const text = (name: string) => String(typed.get(name) || "").trim();
    if (!chosen.length) return setProblem("Choose at least one photograph first.");
    if (!text("contributorName")) return setProblem("Add your name, so the family knows who they are from.");
    if (typed.get("consent") !== "yes") return setProblem("Please tick that you may share these photographs.");
    setProblem("");
    batch.current ||= { receiptToken: secret(), uploadToken: secret() };

    const left: Chosen[] = [];
    const refused: string[] = [];
    let received = 0;
    let receiptUrl = outcome?.receiptUrl || null;
    for (const [index, item] of chosen.entries()) {
      setSending(index + 1);
      const parcel = new FormData();
      for (const name of ["contributorName", "relationship", "contact", "website"]) parcel.set(name, text(name));
      parcel.set("consent", "yes");
      // Said by the sender for these photographs, and only when the box is ticked.
      if (mayUseAi) {
        parcel.set("aiProcessingConsent", "yes");
        parcel.set("restorationPreference", text("restorationPreference") || "clean-preserve");
      }
      parcel.set("title", text(`title-${item.id}`) || "Family photograph");
      for (const name of ["people", "estimatedDate", "story"]) parcel.set(name, text(`${name}-${item.id}`));
      parcel.set("receiptToken", batch.current.receiptToken);
      parcel.set("uploadToken", batch.current.uploadToken);
      parcel.set("clientItemId", item.id);
      parcel.set("file", item.file);
      try {
        const response = await fetch("/api/contribute", { method: "POST", body: parcel });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error || "It didn't arrive. Please try again.");
        received += 1;
        receiptUrl = result.receiptUrl || receiptUrl;
      } catch (error) {
        left.push(item);
        // fetch() itself fails with a TypeError when there is no connection.
        refused.push(`${item.file.name}: ${error instanceof TypeError ? "no connection. It is still here, so please try again." : (error as Error).message}`);
      }
    }
    setSending(0);
    setChosen(left);
    setOutcome({ received: received + (outcome?.received || 0), refused, receiptUrl });
  }

  const thanks = outcome && outcome.received > 0 && (
    <section className="max-w-2xl scroll-mt-4 rounded-2xl bg-sheet p-6 sm:p-9">
      <h2 ref={answer} tabIndex={-1} className="headline text-5xl outline-none">Thank you. {count(outcome.received)} arrived.</h2>
      <p className="mt-4">The family looks at them first. Nothing appears on this site until they have.</p>
      {outcome.receiptUrl && (
        <p className="mt-4">
          <Link className="link" href={outcome.receiptUrl}>This private link</Link> shows what happens to them. Keep it if you want to
          check later.
        </p>
      )}
      {chosen.length === 0 && (
        <p className="mt-6 flex flex-wrap items-center gap-3">
          <button type="button" className="button button-marker" onClick={() => { batch.current = null; setOutcome(null); }}>Send more</button>
          <Link href="/gallery" className="button">See the photographs</Link>
        </p>
      )}
    </section>
  );
  if (thanks && chosen.length === 0) return thanks;

  return (
    <div className="space-y-8">
      {thanks}
      <form onSubmit={submit} noValidate className="max-w-3xl space-y-8" aria-busy={sending > 0}>
        {outcome && outcome.refused.length > 0 && (
          <div role="alert" className="border-l-[6px] border-ink bg-marker p-4">
            <p>{count(outcome.refused.length)} didn&rsquo;t arrive:</p>
            <ul className="mt-1 list-disc pl-5">{outcome.refused.map(line => <li key={line} className="[overflow-wrap:anywhere]">{line}</li>)}</ul>
          </div>
        )}
        <div>
          <label
            className={`relative flex min-h-44 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center focus-within:outline-3 focus-within:outline-offset-3 focus-within:outline-ink ${over ? "border-ink bg-marker" : "border-rule bg-sheet"}`}
            onDragOver={event => { event.preventDefault(); setOver(true); }}
            onDragLeave={() => setOver(false)}
            onDrop={event => { event.preventDefault(); setOver(false); add([...event.dataTransfer.files]); }}
          >
            <span className="headline text-4xl">{chosen.length ? "Add more" : "Choose photographs"}</span>
            <span className="mt-2 text-base text-lead">Up to twelve, 25 MB each. You can also drop them here.</span>
            <input type="file" multiple accept="image/jpeg,image/png,image/webp" className="absolute inset-0 cursor-pointer opacity-0" aria-label="Choose photographs" onChange={event => { add([...(event.target.files || [])]); event.target.value = ""; }} />
          </label>
        </div>

        {chosen.length > 0 && (
          <ol className="space-y-5">
            {chosen.map((item, index) => (
              <li key={item.id} className="grid grid-cols-[6rem_minmax(0,1fr)] gap-4 border-t border-rule pt-5 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-6">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.url} alt={`Photograph ${index + 1}: ${item.file.name}`} className="aspect-[4/5] w-full rounded object-cover" />
                <div className="space-y-3">
                  <label className="block"><span className="gothic text-xl">What is it?</span><input name={`title-${item.id}`} maxLength={180} placeholder="A wedding in Ipoh" className="field mt-1" autoComplete="off" /></label>
                  <details>
                    <summary className="min-h-11 cursor-pointer py-2">Who, when, and its story</summary>
                    <div className="space-y-3 pt-1">
                      <label className="block"><span className="gothic text-xl">Who is in it, left to right</span><input name={`people-${item.id}`} maxLength={500} className="field mt-1" autoComplete="off" /></label>
                      <label className="block"><span className="gothic text-xl">About when</span><input name={`estimatedDate-${item.id}`} maxLength={100} placeholder="Around 1952" className="field mt-1" autoComplete="off" /></label>
                      <label className="block"><span className="gothic text-xl">What you know about it</span><textarea name={`story-${item.id}`} maxLength={5000} rows={3} className="field mt-1" /></label>
                    </div>
                  </details>
                  <button type="button" className="min-h-11 cursor-pointer" onClick={() => setChosen(chosen.filter(other => other.id !== item.id))}><span className="link">Leave this one out</span></button>
                </div>
              </li>
            ))}
          </ol>
        )}

        <fieldset className="border-t-[3px] border-ink pt-5">
          <legend className="sr-only">Versions made with AI</legend>
          <label className="flex cursor-pointer items-start gap-3">
            <input type="checkbox" checked={mayUseAi} onChange={event => setMayUseAi(event.target.checked)} className="mt-1 size-6 shrink-0 accent-ink" />
            <span>
              <strong>The family may have a version made with AI.</strong> A copy is then sent to OpenAI. Your photograph stays as it
              is, and the version is labelled. Photographs with children in them are never sent. Leave this empty and they are only
              kept.
            </span>
          </label>
          {mayUseAi && (
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {intents.map(([value, title, note], index) => (
                <label key={value} className="cursor-pointer rounded-2xl border border-rule bg-sheet p-4 has-checked:border-ink has-checked:bg-ink has-checked:text-cream has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-ink">
                  <input type="radio" name="restorationPreference" value={value} defaultChecked={index === 0} className="sr-only" />
                  <strong className="headline block text-2xl">{title}</strong>
                  <span className="mt-1 block text-base leading-snug">{note}</span>
                </label>
              ))}
            </div>
          )}
        </fieldset>

        <div className="space-y-5 border-t-[3px] border-ink pt-5">
          <label className="block"><span className="gothic text-2xl">Your name</span><input name="contributorName" maxLength={120} autoComplete="name" className="field mt-1" /></label>
          <label className="block"><span className="gothic text-2xl">How you know him or the family (optional)</span><input name="relationship" maxLength={160} autoComplete="off" className="field mt-1" /></label>
          <label className="block"><span className="gothic text-2xl">Phone or email (optional)</span><input name="contact" maxLength={240} autoComplete="email" className="field mt-1" /></label>
          <label className="flex cursor-pointer items-start gap-3">
            <input type="checkbox" name="consent" value="yes" className="mt-1 size-6 shrink-0 accent-ink" />
            <span>I may share these photographs, and the family may keep them and look at them. <Link className="link" href="/privacy">How we look after them</Link>.</span>
          </label>
        </div>
        <div className="absolute -left-[9999px]" aria-hidden="true">
          <label>Leave this empty<input name="website" tabIndex={-1} autoComplete="off" /></label>
        </div>

        {problem && <p role="alert" className="border-l-[6px] border-ink bg-marker p-4">{problem}</p>}
        <div>
          <button type="submit" className="button button-marker w-full sm:w-auto" disabled={sending > 0}>
            {sending ? `Sending ${sending} of ${chosen.length}` : chosen.length ? `Send ${count(chosen.length)} to the family` : "Send to the family"}
          </button>
        </div>
      </form>
    </div>
  );
}
