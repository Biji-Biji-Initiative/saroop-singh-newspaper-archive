"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { ShareLink } from "@/components/share-family";
import { useAddressSearch } from "@/hooks/useAddressSearch";
import { dropDraft, held, hold, keepDraft, keptDraft } from "./draft";

export type PhotoSubject = { id: string; title: string; src: string; width: number; height: number };
export type ClippingSubject = { slug: string; title: string };

type Way = "story" | "identify" | "voice" | "photograph" | "reverse" | "correction";

const ways: { way: Way; title: string; note: string }[] = [
  { way: "story", title: "Tell a story", note: "One line is enough" },
  { way: "identify", title: "Name a face", note: "Tap somebody you know" },
  { way: "voice", title: "Record your voice", note: "In any language" },
  { way: "photograph", title: "Add a photograph", note: "The best copy you have" },
  { way: "reverse", title: "The back of one", note: "Names, dates, stamps" },
  { way: "correction", title: "Put something right", note: "A name, a date, a word" },
];

const LONGEST_RECORDING = 300;
const LARGEST_FILE = 50 * 1024 * 1024;
const EXAMPLE = "This is an example, not a real memory. Yours can be as short as this.";

export function MemoryRoom({ photos, clippings }: { photos: PhotoSubject[]; clippings: ClippingSubject[] }) {
  // Links from a photograph or a clipping say what the memory is about.
  const asked = useAddressSearch();
  const address = asked.toString();
  const about = asked.get("photo") || asked.get("clipping") || asked.get("subject") || "";
  const [practice, setPractice] = useState(false);
  const photo = (!practice && photos.find(item => item.id === about)) || null;
  const clipping = (!practice && clippings.find(item => item.slug === about)) || null;
  const [anchor, setAnchor] = useState<{ x: number; y: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<{ text: string; at?: string } | null>(null);
  const [sent, setSent] = useState<{ name: string; receiptUrl: string | null } | null>(null);

  // A photograph or a clipping says by itself what is asked. Otherwise the reader chooses, or a link has chosen.
  const [picked, setPicked] = useState<Way | null>(held.voice && !about ? "voice" : null);
  const way: Way = photo ? "identify" : clipping ? "correction" : picked ?? ways.find(item => item.way === asked.get("kind"))?.way ?? "story";
  const speaking = way === "voice";
  const picture = way === "photograph" || way === "reverse";
  // A face needs its photograph and a correction its clipping, so that one is chosen first.
  const choosing = !practice && ((way === "identify" && !photo) || (way === "correction" && !clipping));
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [voice, setVoice] = useState<Blob | null>(held.voice);
  const recorder = useRef<MediaRecorder | null>(null);
  const voiceUrl = useMemo(() => (voice ? URL.createObjectURL(voice) : ""), [voice]);

  const form = useRef<HTMLFormElement>(null);
  const thanks = useRef<HTMLHeadingElement>(null);

  useEffect(() => () => { if (voiceUrl) URL.revokeObjectURL(voiceUrl); }, [voiceUrl]);
  useEffect(() => () => { recorder.current?.stream.getTracks().forEach(track => track.stop()); }, []);
  useEffect(() => {
    if (!sent) return;
    // Safari stays at the foot of the page when the form gives way to the thanks, so this can't be left to the focus.
    thanks.current?.focus({ preventScroll: true });
    thanks.current?.closest("section")?.scrollIntoView();
  }, [sent]);

  // Puts back what was there before the reader looked at another page, or tried the practice one.
  useEffect(() => {
    const fields = form.current?.elements;
    // Until the page has read its own address it can't tell which memory this is.
    if (!fields || practice || new URLSearchParams(window.location.search).toString() !== address) return;
    const draft = keptDraft(about);
    for (const [name, value] of Object.entries(draft.fields)) {
      const box = fields.namedItem(name);
      if (box instanceof RadioNodeList) box.value = value;
      else if ((box instanceof HTMLInputElement || box instanceof HTMLTextAreaElement) && !box.value) box.value = value;
    }
    const picture = fields.namedItem("file");
    if (picture instanceof HTMLInputElement && held.file && held.about === about && !picture.files?.length) {
      const chosen = new DataTransfer();
      chosen.items.add(held.file);
      picture.files = chosen.files;
    }
    setAnchor(draft.anchor);
  }, [about, address, practice, sent, way]);

  // What is wrong is said right above the box it is about, and both are brought into view.
  useEffect(() => {
    if (!problem) return;
    const box = problem.at ? form.current?.elements.namedItem(problem.at) : null;
    if (box instanceof HTMLElement) box.focus({ preventScroll: true });
    document.getElementById("problem")?.scrollIntoView({ block: "center" });
  }, [problem]);

  useEffect(() => {
    if (!recording) return;
    const timer = window.setInterval(() => setSeconds(value => {
      if (value + 1 >= LONGEST_RECORDING) recorder.current?.stop();
      return value + 1;
    }), 1000);
    return () => window.clearInterval(timer);
  }, [recording]);

  async function record() {
    setProblem(null);
    if (recording) {
      recorder.current?.stop();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const media = new MediaRecorder(stream);
      const pieces: Blob[] = [];
      media.ondataavailable = event => pieces.push(event.data);
      media.onstop = () => {
        stream.getTracks().forEach(track => track.stop());
        setRecording(false);
        const recorded = new Blob(pieces, { type: media.mimeType || "audio/webm" });
        hold({ voice: recorded });
        setVoice(recorded);
      };
      recorder.current = media;
      setVoice(null);
      setSeconds(0);
      media.start();
      setRecording(true);
    } catch {
      setProblem({ text: "The microphone didn't open. Allow it in your browser, or type your memory instead.", at: "voice" });
    }
  }

  function keep(point = anchor) {
    if (!practice && form.current) keepDraft(about, form.current, point);
  }

  function choosePhotograph(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] || null;
    const wrongKind = file && !/^image\/(jpeg|png|webp)$/.test(file.type);
    if (!practice) hold({ file: null });
    if (wrongKind || (file && file.size > LARGEST_FILE)) {
      event.target.value = "";
      return complain(wrongKind
        ? "That isn't a picture this page can open. Choose a JPEG or PNG. A screenshot of it works too."
        : "That picture is too big to send. The largest is 50 MB.", "file");
    }
    if (!practice) hold({ file, about });
    if (problem?.at === "file") setProblem(null);
  }

  function choose(next: Way) {
    keep();
    if (recording) recorder.current?.stop();
    setProblem(null);
    setPicked(next);
    window.history.replaceState(window.history.state, "", next === "story" ? window.location.pathname : `?kind=${next}`);
  }

  function startPractice() {
    keep();
    setPractice(true);
    setPicked("story");
    setProblem(null);
    const fields = form.current?.elements;
    if (!fields) return;
    window.setTimeout(() => {
      const story = fields.namedItem("story");
      const name = fields.namedItem("claimantName");
      form.current?.scrollIntoView();
      if (story instanceof HTMLTextAreaElement) story.value = EXAMPLE;
      if (name instanceof HTMLInputElement) name.value = "Example Person";
    });
  }

  const complain = (text: string, at?: string) => setProblem({ text, at });
  const problemAt = (at?: string) => problem && problem.at === at && (
    <p id="problem" role="alert" className="my-2 border-l-[6px] border-ink bg-marker p-4">{problem.text}</p>
  );
  const wrong = (at: string) => (problem?.at === at ? { "aria-invalid": true, "aria-describedby": "problem" } : {});

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setProblem(null);
    const typed = new FormData(event.currentTarget);
    const text = (name: string) => String(typed.get(name) || "").trim();
    const name = text("claimantName");
    const person = text("proposedName");

    if (photo && !speaking) {
      if (!person && !text("story")) return complain("Type the person's name, or what you remember about the photograph.", "proposedName");
      if (person && !anchor && !text("positionDescription")) return complain("Tap that person in the photograph, or say where they are standing.", "positionDescription");
    } else if (picture) {
      const chosen = typed.get("file");
      if (!(chosen instanceof File) || !chosen.size) return complain("Choose the photograph first.", "file");
    } else if (speaking ? !voice : !text("story")) {
      return speaking ? complain("Record your memory first, or type it instead.", "voice") : complain("Write what you remember. One line is enough.", "story");
    }
    if (!name) return complain("Add your name, so the family knows who it is from.", "claimantName");

    if (practice) {
      setSent({ name, receiptUrl: null });
      return;
    }

    const memory = new FormData();
    memory.set("consent", "yes");
    memory.set("website", text("website"));
    memory.set("claimantName", name);
    memory.set("relationship", text("relationship"));
    memory.set("contact", text("contact"));
    // Nothing may be shown unless the sender picked it here.
    const showing = text("showing") || "private";
    memory.set("attribution", showing);
    if (showing !== "private") memory.set("mayPublish", "yes");
    memory.set("story", text("story"));
    if (speaking && voice) {
      memory.set("kind", "voice");
      memory.set("file", voice, voice.type.includes("mp4") ? "memory.m4a" : "memory.webm");
    } else if (photo && person) {
      memory.set("kind", "identify");
      memory.set("proposedName", person);
      memory.set("positionDescription", text("positionDescription"));
      if (anchor) {
        memory.set("anchorX", String(anchor.x));
        memory.set("anchorY", String(anchor.y));
      }
    } else {
      memory.set("kind", clipping ? "correction" : picture ? way : "story");
    }
    // Only what the reader opened this page from is attached. Nothing is guessed.
    if (photo) memory.set("subjectId", photo.id);
    else if (clipping) memory.set("subjectId", clipping.slug);
    const file = typed.get("file");
    if (!speaking && file instanceof File && file.size > 0) memory.set("file", file);

    setBusy(true);
    try {
      const response = await fetch("/api/memories", { method: "POST", body: memory });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        const refusedFile = response.status === 413 || response.status === 415;
        return complain(result.error || "It didn't send. Your words are still here, so please try again.", refusedFile ? (speaking ? "voice" : "file") : undefined);
      }
      dropDraft(about);
      setSent({ name, receiptUrl: result.receiptUrl || null });
    } catch {
      complain("It didn't send. Your words are still here. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  function startAgain() {
    setSent(null);
    setPractice(false);
    setAnchor(null);
    setVoice(held.voice);
  }

  if (sent) {
    return (
      <section className="mt-8 max-w-2xl scroll-mt-4 bg-sheet p-6 sm:p-9">
        <h2 ref={thanks} tabIndex={-1} className="headline text-5xl outline-none">
          {practice ? "That was a practice run" : `Thank you, ${sent.name}`}
        </h2>
        {practice ? (
          <p className="mt-4">Nothing was sent and nothing was saved. When it is real, this page thanks you and gives you a private link.</p>
        ) : (
          <>
            <p className="mt-4">Your memory is waiting for the family to read. Nothing appears on this site until they have reviewed it.</p>
            {sent.receiptUrl && (
              <p className="mt-4">
                <Link className="link" href={sent.receiptUrl}>This private link</Link> shows whether it has been read. Keep it if
                you want to check later.
              </p>
            )}
            {sent.receiptUrl && (
              <p className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
                <ShareLink path={sent.receiptUrl} label="Keep the private link" text="My memory of Saroop Singh, sent to his family. This link shows whether they have read it." />
              </p>
            )}
          </>
        )}
        <div className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-3">
          <button type="button" className="button button-marker" onClick={startAgain}>{practice ? "Write a real one" : photo ? "Name someone else" : "Add another"}</button>
          <Link href="/" className="gothic inline-flex min-h-11 items-center text-2xl"><span className="link">Back to his story</span></Link>
        </div>
      </section>
    );
  }

  const pictureBox = (
    <div>
      <label className="gothic block text-2xl" htmlFor="file">
        {way === "reverse" ? "A picture of the back" : way === "photograph" ? "The photograph" : "A photograph (optional)"}
      </label>
      {problemAt("file")}
      <input id="file" name="file" type="file" accept="image/jpeg,image/png,image/webp" onChange={choosePhotograph} className="field mt-1 cursor-pointer file:mr-4 file:rounded-full file:border-0 file:bg-ink file:px-4 file:py-1.5 file:text-sheet" {...wrong("file")} />
      <p className="mt-1 text-base text-lead">
        The family keeps it with your words. It isn&rsquo;t put on this site with them.
        {way === "photograph" && <> <Link className="link" href="/contribute">Have several? Send up to twelve at once</Link>.</>}
      </p>
    </div>
  );

  const chooser = !photo && !clipping && !practice && (
    <ul className="ways mt-7" aria-label="What would you like to give?">
      {ways.map(item => (
        <li key={item.way}>
          <button type="button" aria-pressed={way === item.way} onClick={() => choose(item.way)}>
            <strong>{item.title}</strong>
            <span>{item.note}</span>
          </button>
        </li>
      ))}
    </ul>
  );

  if (choosing) {
    return (
      <div className="max-w-2xl">
        {chooser}
        {way === "identify" ? (
          <section className="mt-8" aria-labelledby="which">
            <h2 id="which" className="headline text-4xl">Which photograph?</h2>
            <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
              {photos.map(item => (
                <li key={item.id}>
                  <a href={`/remember?photo=${item.id}`} className="group block">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.src} width={item.width} height={item.height} alt="" loading="lazy" decoding="async" className="aspect-[4/5] w-full rounded object-cover object-top" />
                    <span className="mt-2 block leading-tight"><span className="link">{item.title}</span></span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ) : (
          <section className="mt-8" aria-labelledby="which">
            <h2 id="which" className="headline text-4xl">Which clipping?</h2>
            <ul className="mt-3">
              {clippings.map(item => (
                <li key={item.slug} className="border-t border-rule">
                  <a href={`/remember?clipping=${item.slug}`} className="block min-h-11 py-2.5"><span className="link">{item.title}</span></a>
                </li>
              ))}
            </ul>
            <p className="mt-5">
              Is it about a photograph, or about these pages?{" "}
              <button type="button" className="cursor-pointer" onClick={() => choose("story")}><span className="link">Write it in your own words</span></button>
            </p>
          </section>
        )}
      </div>
    );
  }

  return (
    <div>
    {chooser}
    <form ref={form} onSubmit={submit} onInput={() => keep()} noValidate className="mt-8 max-w-2xl scroll-mt-4 space-y-7" aria-busy={busy}>
      {practice ? (
        <p className="bg-marker p-4" role="status">
          Practice run. The words below are made up, and pressing the button sends nothing.{" "}
          <button type="button" className="underline underline-offset-4" onClick={() => { form.current?.reset(); setPractice(false); }}>Stop practising</button>
        </p>
      ) : null}

      {clipping && (
        <p className="doubt">About this clipping: {clipping.title}.</p>
      )}

      {photo && !speaking && (
        <fieldset className="space-y-5">
          <legend className="gothic text-2xl">Who do you know in this photograph? Tap them.</legend>
          <button
            type="button"
            className="relative block w-full cursor-crosshair"
            aria-label="The photograph. Tap the person you know, or describe where they are below."
            onClick={event => {
              const area = event.currentTarget.getBoundingClientRect();
              if (!event.detail) return; // Pressed from the keyboard, so there is no point to mark.
              const point = { x: (event.clientX - area.left) / area.width, y: (event.clientY - area.top) / area.height };
              setAnchor(point);
              keep(point);
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo.src} width={photo.width} height={photo.height} alt={photo.title} className="block h-auto w-full" />
            {anchor && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute size-10 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-marker shadow-[0_0_0_2px_#141414]"
                style={{ left: `${anchor.x * 100}%`, top: `${anchor.y * 100}%` }}
              />
            )}
          </button>
          <div>
            <label className="gothic block text-2xl" htmlFor="proposedName">Their name</label>
            {problemAt("proposedName")}
            <input id="proposedName" name="proposedName" className="field mt-1" autoComplete="off" {...wrong("proposedName")} />
          </div>
          <div>
            <label className="gothic block text-2xl" htmlFor="positionDescription">Where they are, if tapping doesn&rsquo;t work</label>
            {problemAt("positionDescription")}
            <input id="positionDescription" name="positionDescription" className="field mt-1" autoComplete="off" {...wrong("positionDescription")} />
            <p className="mt-1 text-base text-lead">For example: back row, second from the left.</p>
          </div>
        </fieldset>
      )}

      {picture && pictureBox}

      {speaking ? (
        <div>
          <p className="gothic text-2xl">Say what you remember, in any language</p>
          {problemAt("voice")}
          <div className="mt-2 flex flex-wrap items-center gap-4">
            <button type="button" className="button button-marker min-w-44" onClick={record}>
              {recording ? "Stop" : voice ? "Record again" : "Start recording"}
            </button>
            {recording && (
              <span className="headline text-5xl tabular-nums" role="timer">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}</span>
            )}
          </div>
          {voice && !recording && <audio controls src={voiceUrl} className="mt-4 w-full" />}
          <p className="mt-3 text-base text-lead">Up to five minutes. You can listen before you send it.</p>
          <button type="button" className="mt-2 min-h-11 cursor-pointer" onClick={() => choose("story")}>
            <span className="link">Type it instead</span>
          </button>
        </div>
      ) : (
        <div>
          <label className="gothic block text-2xl" htmlFor="story">
            {clipping
              ? "What should be added or put right?"
              : photo
                ? "Anything else you remember (optional)"
                : way === "reverse"
                  ? "Which photograph is it, and what does it say? (optional)"
                  : way === "photograph"
                    ? "Who, where and when, if you know (optional)"
                    : "What do you remember?"}
          </label>
          {problemAt("story")}
          <textarea id="story" name="story" rows={photo || picture ? 3 : 6} maxLength={8000} className="field mt-1" {...wrong("story")} />
        </div>
      )}

      {!photo && !speaking && !picture && pictureBox}

      <div>
        <label className="gothic block text-2xl" htmlFor="claimantName">Your name</label>
        {problemAt("claimantName")}
        <input id="claimantName" name="claimantName" className="field mt-1" autoComplete="name" maxLength={120} {...wrong("claimantName")} />
      </div>
      <div>
        <label className="gothic block text-2xl" htmlFor="relationship">How you know him or the family (optional)</label>
        <input id="relationship" name="relationship" className="field mt-1" autoComplete="off" maxLength={160} />
      </div>
      <div>
        <label className="gothic block text-2xl" htmlFor="contact">Phone or email (optional)</label>
        <input id="contact" name="contact" className="field mt-1" autoComplete="email" maxLength={240} />
        <p className="mt-1 text-base text-lead">Only so the family can ask you more. It is never shown on this site.</p>
      </div>
      {!photo && !clipping && !speaking && (
        <fieldset>
          <legend className="gothic text-2xl">May the family put your words on this site?</legend>
          {[
            ["private", "No, they are only for the family"],
            ["anonymous", "Yes, without my name"],
            ["named", "Yes, with my name"],
          ].map(([value, label]) => (
            <label key={value} className="flex min-h-11 cursor-pointer items-center gap-3 py-1.5">
              <input type="radio" name="showing" value={value} defaultChecked={value === "private"} className="size-6 shrink-0 accent-ink" />
              <span>{label}</span>
            </label>
          ))}
        </fieldset>
      )}
      <div className="absolute -left-[9999px]" aria-hidden="true">
        <label>Leave this empty<input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>

      {problemAt()}

      <div>
        <button type="submit" className="button w-full sm:w-auto" disabled={busy || recording}>
          {busy ? "Sending" : practice ? "Send the practice one" : "Send it to the family"}
        </button>
        <p className="mt-3 text-base text-lead">
          By sending it you agree that the family may keep it and read it. Nothing appears on this site until they have
          reviewed it. <Link className="link" href="/privacy">How we look after it</Link>.
        </p>
        {!practice && !photo && (
          <p className="mt-6">
            Not sure? <button type="button" className="cursor-pointer" onClick={startPractice}><span className="link">Try it with a made-up memory</span></button>{" "}
            <span className="block text-base text-lead">Nothing is sent.</span>
          </p>
        )}
      </div>
    </form>
    </div>
  );
}
