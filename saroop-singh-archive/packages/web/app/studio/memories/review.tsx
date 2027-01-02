"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { readableDate } from "@/components/clipping";
import { FamilyWords } from "@/components/family-words";
import { fetchAllPublicGallery } from "@/lib/fetch-public-gallery";

type Memory = {
  id: string;
  kind: string;
  subjectId?: string;
  anchorX?: number | null;
  anchorY?: number | null;
  claimantName: string;
  claimantRelationship?: string;
  claimantContact?: string;
  proposedName?: string;
  story: string;
  howKnown: string;
  attribution: string;
  /** The sender agreed to these words, or this recording, going on the site. */
  mayPublish: boolean;
  status: string;
  createdAt: string;
  assetUrl?: string;
  assetType?: string;
  assetName?: string;
  publicIdentity?: { id: string; name: string; status: string } | null;
};

type Photograph = { id: string; title: string; originalUrl: string };
type Done = { text: string; see?: string };
type Portrait = { src: string; width: number; height: number };

const where: Record<string, string> = {
  submitted: "Waiting to be read",
  clarify: "You have a question for them",
  corroborated: "Read, and it fits what you know",
  conflicting: "Read, and it disagrees with something else",
  approved: "Read and accepted",
  published: "On the site",
  private: "Kept in the family",
  rejected: "Not used",
  withdrawn: "They took it back",
};

async function fetchAllMemories() {
  const all: Memory[] = [];
  for (let page = 1; page <= 100; page += 1) {
    const response = await fetch(`/api/studio/memories?limit=100&page=${page}`);
    if (!response.ok) throw new Error("The memories didn't load.");
    const data = await response.json() as { memories?: Memory[]; hasNextPage?: boolean };
    all.push(...(data.memories || []));
    if (!data.hasNextPage) return all;
  }
  throw new Error("There are more memories than this page can load.");
}

async function send(url: string, method: string, body?: object): Promise<string | undefined> {
  const response = await fetch(url, {
    method,
    headers: body ? { "content-type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const answer = await response.json().catch(() => ({})) as { error?: string; see?: string };
  if (response.ok) return answer.see;
  throw new Error(answer.error || "That didn't save. Please try again.");
}

/** The phone number or email they left, ready to use. */
function Contact({ address }: { address: string }) {
  const way = /^\S+@\S+$/.test(address) ? `mailto:${address}` : /^[+(\d][\d\s().-]{5,}$/.test(address) ? `tel:${address.replace(/[^+\d]/g, "")}` : "";
  return way ? <a className="link" href={way}>{address}</a> : address;
}

/** What the memory is about: the photograph with the place they tapped, or a link to the clipping. */
function About({ memory, photograph }: { memory: Memory; photograph?: Photograph }) {
  if (!memory.subjectId) return null;
  if (!photograph) {
    // Every clipping's address has underscores in it (date_newspaper_title). A photograph's never does.
    const clipping = memory.subjectId.includes("_");
    return (
      <p className="mt-4">
        <Link className="link" href={`/${clipping ? "articles" : "gallery"}/${memory.subjectId}`}>
          {clipping ? "The clipping it is about" : "The photograph it is about"}
        </Link>
      </p>
    );
  }
  return (
    <div className="relative mt-5 max-w-md">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={photograph.originalUrl} alt={photograph.title} loading="lazy" className="block h-auto w-full" />
      {memory.anchorX != null && memory.anchorY != null && (
        <span
          role="img"
          aria-label="The person they mean"
          className="absolute size-12 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-marker shadow-[0_0_0_2px_#141414]"
          style={{ left: `${memory.anchorX / 100}%`, top: `${memory.anchorY / 100}%` }}
        />
      )}
    </div>
  );
}

const signed = (memory: Memory) => ["named", "introduced"].includes(memory.attribution);

/** Exactly what the sender agreed to, as the film shows it. */
function InTheFilm({ memory, portrait }: { memory: Memory; portrait: Portrait }) {
  return (
    <div className="film-preview mt-5">
      <FamilyWords
        words={memory.story}
        from={signed(memory) ? memory.claimantName : ""}
        relation={(memory.attribution === "introduced" && memory.claimantRelationship) || ""}
        voice={(memory.kind === "voice" && memory.assetUrl) || null}
        picture={portrait}
      />
    </div>
  );
}

export function MemoryReview({ portrait }: { portrait: Portrait }) {
  const [memories, setMemories] = useState<Memory[] | null>(null);
  const [photographs, setPhotographs] = useState<Photograph[]>([]);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  /** What went wrong with one memory, said on its own card. */
  const [problem, setProblem] = useState<{ id: string; text: string } | null>(null);
  /** What was just done with one memory, said on its own card. */
  const [done, setDone] = useState<Done & { id: string } | null>(null);
  /** Memories read on this visit stay where they are, so nothing jumps away under the reader. */
  const [justRead, setJustRead] = useState<string[]>([]);

  const load = useCallback(async () => {
    const [sent, gallery] = await Promise.all([fetchAllMemories(), fetchAllPublicGallery<Photograph>()]);
    setMemories(sent);
    setPhotographs(gallery.items);
  }, []);

  useEffect(() => {
    // The list is private, so it is fetched after sign-in and never written into the page.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load().catch(problem => setError(problem.message));
  }, [load]);

  async function act(memory: Memory, change: () => Promise<string | undefined>, after?: Done) {
    setBusy(memory.id);
    setProblem(null);
    setDone(null);
    try {
      const see = await change();
      if (memory.status === "submitted") setJustRead(ids => [...ids, memory.id]);
      await load();
      if (after) setDone({ id: memory.id, see, ...after });
    } catch (failure) {
      setProblem({ id: memory.id, text: failure instanceof Error ? failure.message : "That didn't save. Please try again." });
    } finally {
      setBusy("");
    }
  }

  const decide = (memory: Memory, status: string, after?: Done) => act(memory, () => send("/api/studio/memories", "PATCH", { id: memory.id, status }), after);

  function publish(memory: Memory) {
    const voice = memory.kind === "voice";
    const name = signed(memory) ? `with the name ${memory.claimantName}` : "without a name";
    const picture = memory.assetUrl && !voice ? " What they sent with it stays private." : "";
    if (window.confirm(`Put ${voice ? "this recording" : "these words"} in the film, ${name}? Anybody will be able to ${voice ? "hear it" : "read them"}.${picture}`)) {
      decide(memory, "published", { text: "It is on the site now." });
    }
  }

  function name(memory: Memory, show: boolean) {
    const who = memory.publicIdentity?.name || memory.proposedName;
    if (!window.confirm(show ? `Show "${who}" on the photograph? Anybody will be able to read it.` : `Take "${who}" off the photograph?`)) return;
    act(memory, () => send(`/api/studio/memories/${memory.id}/public-identity`, show ? "POST" : "DELETE"), {
      text: show ? "The name is on the photograph." : "The name is off the photograph.",
      see: `/gallery/${memory.subjectId}`,
    });
  }

  const waiting = memories?.filter(memory => memory.status === "submitted").length || 0;
  const unread = memories?.filter(memory => memory.status === "submitted" || justRead.includes(memory.id)) || [];
  const read = memories?.filter(memory => !unread.includes(memory)) || [];

  function card(memory: Memory) {
    const named = memory.publicIdentity?.status === "published";
    const checked = ["corroborated", "approved"].includes(memory.status);
    const identifies = memory.kind === "identify" && Boolean(memory.proposedName);
    const choice = (status: string, label: string) => memory.status !== status && (
      <button key={status} type="button" className="button bg-sheet text-ink outline-2 -outline-offset-2 outline-ink hover:bg-marker" disabled={busy === memory.id} onClick={() => decide(memory, status)}>{label}</button>
    );
    return (
      <li key={memory.id} className="border-t-[3px] border-ink pt-5">
        <p className="gothic text-xl">
          <span className="marked">{where[memory.status] || memory.status}</span>
          {named && ". The name is on the photograph"}
        </p>
        <h3 className="headline mt-2 text-4xl">
          {memory.claimantName}{memory.claimantRelationship ? `, ${memory.claimantRelationship}` : ""}
        </h3>
        <p className="mt-1 text-base text-lead [overflow-wrap:anywhere]">
          Sent on {readableDate(memory.createdAt.slice(0, 10))}.{" "}
          {memory.claimantContact ? <>To ask them more: <Contact address={memory.claimantContact} />.</> : "They left no phone number or email, so you can’t ask them more."}
        </p>

        {identifies && <p className="mt-4 text-xl">Says this is <strong>{memory.proposedName}</strong>.</p>}
        {memory.story && !memory.mayPublish && <blockquote className="mt-4 max-w-[40rem] whitespace-pre-line border-l-[6px] border-marker pl-5 text-xl [overflow-wrap:anywhere]">{memory.story}</blockquote>}
        {memory.howKnown && <p className="mt-3">How they know: {memory.howKnown}</p>}
        <About memory={memory} photograph={photographs.find(photograph => photograph.id === memory.subjectId)} />
        {memory.mayPublish && <InTheFilm memory={memory} portrait={portrait} />}
        {memory.assetUrl && !(memory.mayPublish && memory.kind === "voice") && (memory.assetType?.startsWith("audio/") ? (
          <audio src={memory.assetUrl} controls className="mt-5 w-full max-w-md" />
        ) : (
          <a href={memory.assetUrl} className="mt-5 block max-w-md">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={memory.assetUrl} alt={`The photograph they sent, ${memory.assetName || "without a name"}`} loading="lazy" className="block h-auto w-full" />
          </a>
        ))}

        {["story", "voice"].includes(memory.kind) && (
          <p className="doubt mt-5 max-w-[40rem]">
            {memory.mayPublish
              ? `This is how it will look in the film. They said yes to that, ${signed(memory) ? "with their name" : "without their name"}.`
              : "They have not agreed to this going on the site. Ask them before you use it."}
          </p>
        )}

        <div className="mt-5 flex flex-wrap gap-2">
          {memory.mayPublish && memory.status !== "published" && (
            <button type="button" className="button button-marker" disabled={busy === memory.id} onClick={() => publish(memory)}>Put it in the film</button>
          )}
          {memory.status === "published" && (
            <button type="button" className="button button-marker" disabled={busy === memory.id} onClick={() => decide(memory, "private", { text: "It is off the site. It stays in the family." })}>Take it off the site</button>
          )}
          {identifies && !checked && (
            <button type="button" className="button button-marker" disabled={busy === memory.id} onClick={() => decide(memory, "corroborated")}>Yes, that is them</button>
          )}
          {identifies && checked && !named && (
            <button type="button" className="button button-marker" disabled={busy === memory.id} onClick={() => name(memory, true)}>Show the name on the photograph</button>
          )}
          {named ? (
            <button type="button" className="button button-marker" disabled={busy === memory.id} onClick={() => name(memory, false)}>Take the name off the photograph</button>
          ) : memory.status !== "published" && [
            choice("private", "Keep it in the family"),
            memory.claimantContact && choice("clarify", "I have a question for them"),
            choice("rejected", "Don't use it"),
            choice("withdrawn", "They took it back"),
          ]}
        </div>
        <div role="status">
          {done?.id === memory.id && (
            <p className="mt-4 max-w-2xl border-l-[6px] border-ink bg-marker p-4">
              {done.text}{done.see && <> <a className="underline underline-offset-4" href={done.see}>See it there</a>.</>}
            </p>
          )}
        </div>
        {problem?.id === memory.id && <p role="alert" className="mt-4 max-w-2xl border-l-[6px] border-ink bg-marker p-4">{problem.text}</p>}
      </li>
    );
  }

  return (
    <main className="page pb-20 pt-6 sm:pt-10">
      <h1 className="headline text-6xl sm:text-8xl">Memories people sent</h1>
      <p className="mt-4 max-w-[38rem]">
        Only the family can see this page. Each sender has a private link that says what you decided, and never what they wrote.
        To ask somebody a question, use the phone number or email they left.
      </p>
      <p className="mt-3 flex flex-wrap gap-x-7">
        <Link className="inline-flex min-h-11 items-center" href="/studio"><span className="link">Photographs and AI versions</span></Link>
        {/* A plain link: a Next one would be fetched ahead of time and sign the reader out. */}
        <a className="inline-flex min-h-11 items-center" href="/api/studio/session/logout?return_to=%2F"><span className="link">Sign out</span></a>
      </p>
      {error && (
        <div role="alert" className="mt-6 max-w-2xl border-l-[6px] border-ink bg-marker p-4">
          <p>{error}</p>
          {!memories && <button type="button" className="button mt-3" onClick={() => { setError(""); load().catch(problem => setError(problem.message)); }}>Try again</button>}
        </div>
      )}
      {!memories && !error && <p className="mt-10" role="status">Opening the memories</p>}
      {memories && (
        <>
          <h2 className="headline mt-10 text-5xl">{waiting === 0 ? "Nothing waiting to be read" : `${waiting} waiting to be read`}</h2>
          <ul className="mt-6 space-y-12">{unread.map(card)}</ul>
          {read.length > 0 && (
            <>
              <h2 className="headline mt-16 text-5xl">Already read</h2>
              <ul className="mt-6 space-y-12">{read.map(card)}</ul>
            </>
          )}
        </>
      )}
    </main>
  );
}
