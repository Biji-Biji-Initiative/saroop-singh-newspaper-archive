"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { RestorationCompare } from "@/components/restoration-compare";
import { displayUrl } from "@/lib/photograph-display";
import { buildRestorationPrompt, hasKnownChildren, RESTORATION_MODELS, type RestorationRecipe } from "@/lib/restoration-contract";

type Version = {
  id: string;
  model: string;
  recipe: string;
  prompt: string;
  reviewStatus?: string;
  familyRating?: number | null;
  galleryRank?: number | null;
  galleryVisibility?: "visible" | "hidden";
  status: string;
  error?: string | null;
  outputUrl?: string | null;
};

type Photograph = {
  id: string;
  title: string;
  description: string;
  people: string;
  estimatedDate?: string;
  tags: string[];
  rights?: string;
  status: string;
  createdBy?: string;
  contributorName?: string;
  contributorRelationship?: string;
  contributorContact?: string;
  restorationPreference?: string;
  aiProcessingConsent?: string;
  aiProcessingConsentWordingVersion?: string | null;
  aiProcessingConsentRecordedAt?: string | null;
  originalName: string;
  originalBytes?: number;
  originalSha256?: string;
  originalUrl: string;
  publishedUrl?: string | null;
  runs: Version[];
};

const PROGRAM = "gpt-image-2.6-sunburst" as const;

const kinds: { id: RestorationRecipe; name: string; made: string; note: string }[] = [
  { id: "conservative", name: "Clean it", made: "Cleaned", note: "Takes off dust and light scratches, and brings back faded greys." },
  { id: "structural", name: "Repair the damage", made: "Repaired", note: "Fills in tears, creases and missing paper. What it fills in is a guess." },
  { id: "colourResearch", name: "Add colour", made: "Coloured", note: "Every colour is a guess. Nobody knows the real ones." },
];
const made = (version: Version) => kinds.find(kind => kind.id === version.recipe)?.made || "An older version";

const where: Record<string, string> = {
  submitted: "Sent in, waiting for you",
  private: "Only the family can see it",
  published: "On the site",
  rejected: "Not used",
};

const asked: Record<string, string> = {
  "original-only": "They asked us to keep it as it is, with no AI.",
  "repair-damage": "They asked for the damage to be repaired.",
  "explore-colour": "They asked for a version in colour.",
};

/** The small copy when we have one, so a phone doesn't load every full scan. */
const picture = (photograph: Photograph, width: number) =>
  displayUrl({ originalImageUrl: photograph.originalUrl, original: { sha256: photograph.originalSha256 } }, width);

const quiet = "button bg-sheet text-ink outline-2 -outline-offset-2 outline-ink hover:bg-marker";

type Said = { where: string; text: string; wrong?: boolean };

/** What happened, said beside the button that was pressed. */
function Answer({ said, at }: { said: Said | null; at: string }) {
  if (said?.where !== at) return null;
  return said.wrong
    ? <p role="alert" className="mt-4 max-w-2xl border-l-[6px] border-ink bg-marker p-4">{said.text}</p>
    : <p role="status" className="mt-4 max-w-2xl border-l-[6px] border-marker bg-sheet p-4">{said.text}</p>;
}

function Field({ name, label, value, hint, rows }: { name: string; label: string; value?: string; hint?: string; rows?: number }) {
  return (
    <div>
      <label className="gothic block text-2xl" htmlFor={name}>{label}</label>
      {rows
        ? <textarea id={name} name={name} rows={rows} defaultValue={value} aria-describedby={hint && `${name}-hint`} className="field mt-1 resize-y" />
        : <input id={name} name={name} defaultValue={value} aria-describedby={hint && `${name}-hint`} className="field mt-1" />}
      {hint && <p id={`${name}-hint`} className="mt-1 text-base text-lead">{hint}</p>}
    </div>
  );
}

export function Studio({ displayName, initialImageId, commissioning = false, canMakeVersions }: {
  displayName: string;
  initialImageId?: string;
  commissioning?: boolean;
  canMakeVersions: boolean;
}) {
  const [photographs, setPhotographs] = useState<Photograph[] | null>(null);
  const [chosenId, setChosenId] = useState(initialImageId);
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<Said | null>(null);
  const [preview, setPreview] = useState("");
  const [edited, setEdited] = useState(false);
  const [mayShow, setMayShow] = useState(false);
  const [compared, setCompared] = useState<Record<string, boolean>>({});
  const [kind, setKind] = useState<RestorationRecipe>("conservative");
  const [facts, setFacts] = useState("");
  const [agreement, setAgreement] = useState("");
  const [noChildren, setNoChildren] = useState(false);
  const scrolled = useRef(false);
  const chosen = photographs?.find(photograph => photograph.id === chosenId);

  const load = useCallback(async () => {
    const response = await fetch("/api/studio/images");
    if (!response.ok) throw new Error("The photographs didn't load. Nothing has been changed.");
    const data = await response.json() as { images?: Photograph[] };
    setPhotographs(data.images || []);
  }, []);

  const open = useCallback(() => {
    load().then(() => setSaid(null), () => setSaid({ where: "list", text: "The photographs didn't load. Nothing has been changed.", wrong: true }));
  }, [load]);

  useEffect(open, [open]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  useEffect(() => {
    if (scrolled.current || !initialImageId || !photographs) return;
    scrolled.current = true;
    document.getElementById(commissioning ? "new-render" : "photograph")?.scrollIntoView();
  }, [commissioning, initialImageId, photographs]);

  function choose(id: string) {
    setChosenId(id);
    setEdited(false);
    setMayShow(false);
    setCompared({});
    setFacts("");
    setAgreement("");
    setNoChildren(false);
    setSaid(null);
    requestAnimationFrame(() => {
      document.getElementById("photograph")?.scrollIntoView();
      document.getElementById("photograph-name")?.focus({ preventScroll: true });
    });
  }

  /** Sends one change, says how it went beside the button, and returns the answer when it worked. */
  async function send(at: string, waiting: string, done: string, url: string, method: string, body: FormData | object) {
    setBusy(true);
    setSaid({ where: at, text: waiting });
    try {
      const response = await fetch(url, body instanceof FormData
        ? { method, body }
        : { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) },
      ).catch(() => { throw new Error("There is no connection. Check it and look again before you repeat this."); });
      const answer = await response.json().catch(() => ({})) as { error?: string; id?: string };
      if (!response.ok) throw new Error(answer.error || "That didn't work. Please try again.");
      await load();
      setSaid({ where: at, text: done });
      return answer;
    } catch (problem) {
      setSaid({ where: at, text: problem instanceof Error ? problem.message : "That didn't work. Please try again.", wrong: true });
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function add(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!preview) {
      setSaid({ where: "add", text: "Choose a photograph first.", wrong: true });
      return;
    }
    const answer = await send("add", "Adding it", "It is here. Only the family can see it until you put it on the site.", "/api/studio/images", "POST", new FormData(form));
    if (!answer?.id) return;
    form.reset();
    setPreview("");
    choose(answer.id);
    setSaid({ where: "facts", text: "Added. Only the family can see it until you put it on the site." });
  }

  async function save(photograph: Photograph, form: HTMLFormElement, status?: "private" | "rejected") {
    const written = new FormData(form);
    const text = (name: string) => String(written.get(name) || "");
    const done = status === "private" ? "Kept. Only the family can see it." : status === "rejected" ? "Marked as not used. The photograph itself is still kept." : "Saved.";
    const answer = await send("facts", "Saving", done, `/api/studio/images/${photograph.id}`, "PATCH", {
      title: text("title"),
      people: text("people"),
      estimatedDate: text("estimatedDate"),
      description: text("description"),
      rights: text("rights"),
      tags: text("tags").split(",").map(tag => tag.trim()).filter(Boolean),
      ...(status ? { status } : {}),
    });
    if (answer) setEdited(false);
  }

  async function show(photograph: Photograph, version?: Version) {
    const at = version?.id || "show";
    if (edited) return setSaid({ where: at, text: "Save what you changed first.", wrong: true });
    if (!(version ? compared[version.id] : mayShow)) return setSaid({ where: at, text: "Tick the box first.", wrong: true });
    const answer = await send(at, "Putting it on the site", "It is on the site now.", "/api/studio/publish", "POST", {
      imageId: photograph.id, runId: version?.id, publish: true, publicationConfirmed: true, comparisonConfirmed: version ? true : undefined,
    });
    if (answer) setMayShow(false);
  }

  function takeOff(photograph: Photograph) {
    if (!window.confirm("Take this photograph off the site? The family keeps it here.")) return;
    send("show", "Taking it off", "It is off the site. The family still has it here.", "/api/studio/publish", "POST", { imageId: photograph.id, publish: false });
  }

  async function make(photograph: Photograph) {
    if (!noChildren) return setSaid({ where: "make", text: "Tick the box first.", wrong: true });
    await send("make", "Making it. This takes about a minute, so please keep the page open.", "It is ready, above. Compare it with the original before you decide anything.", "/api/studio/restore", "POST", {
      imageId: photograph.id, model: PROGRAM, recipe: kind, notes: facts, noChildren,
    });
  }

  const arrange = (version: Version, change: { rating?: number | null; rank?: number; visibility?: "visible" | "hidden" }, done: string) =>
    send(version.id, "Saving", done, `/api/studio/runs/${version.id}/curation`, "PATCH", change);

  function versionOf(photograph: Photograph, version: Version) {
    const onSite = ["approved", "recovered-historical"].includes(version.reviewStatus || "");
    const hidden = version.galleryVisibility === "hidden";
    const ready = photograph.runs.filter(run => run.status === "ready" && run.outputUrl).length;
    if (!version.outputUrl) {
      return (
        <li key={version.id} className="border-t-2 border-rule pt-5">
          <h4 className="headline text-3xl">{made(version)}</h4>
          <p className="mt-2">{version.status === "failed" ? "This one didn't work. Nothing was changed." : "Still being made. Look again in a minute."}</p>
        </li>
      );
    }
    return (
      <li key={version.id} className="border-t-2 border-rule pt-5">
        <h4 className="headline text-3xl">{made(version)}</h4>
        <p className="mt-1 text-base text-lead">Made by {version.model}. {onSite ? hidden ? "Hidden from the site." : "On the site, with the AI versions." : "Only the family can see it."}</p>
        <RestorationCompare originalUrl={photograph.originalUrl} studyUrl={version.outputUrl} title={photograph.title} studyLabel="AI version" className="mt-4 max-w-2xl" />
        {onSite ? (
          <div className="mt-5 flex flex-wrap items-end gap-x-4 gap-y-3">
            <button type="button" className={quiet} disabled={busy} onClick={() => arrange(version, { visibility: hidden ? "visible" : "hidden" }, hidden ? "It is on the site again." : "It is hidden from the site. The family still has it here.")}>
              {hidden ? "Show it on the site" : "Hide it from the site"}
            </button>
            {ready > 1 && !hidden && (
              <label className="gothic text-xl">
                Its place in the row
                <select className="field mt-1" disabled={busy} value={version.galleryRank || ""} onChange={event => event.target.value && arrange(version, { visibility: "visible", rank: Number(event.target.value) }, "The order is saved.")}>
                  <option value="">Not set</option>
                  {Array.from({ length: ready }, (_, index) => <option key={index + 1} value={index + 1}>{index + 1}</option>)}
                </select>
              </label>
            )}
          </div>
        ) : (
          <>
            <label className="mt-5 flex max-w-2xl cursor-pointer items-start gap-3">
              <input type="checkbox" className="mt-1.5 size-6 shrink-0 accent-ink" checked={Boolean(compared[version.id])} onChange={event => setCompared({ ...compared, [version.id]: event.target.checked })} />
              <span>We compared the faces, hands, clothes and writing with the original, and we may show this.</span>
            </label>
            <button type="button" className="button button-marker mt-4" disabled={busy} onClick={() => show(photograph, version)}>Put this AI version on the site</button>
          </>
        )}
        <label className="gothic mt-5 block max-w-xs text-xl">
          How good is it? Only the family sees this
          <select className="field mt-1" disabled={busy} value={version.familyRating || ""} onChange={event => arrange(version, { rating: Number(event.target.value) || null }, "Saved.")}>
            <option value="">Not rated</option>
            {["1, poor", "2", "3", "4", "5, very good"].map((label, index) => <option key={label} value={index + 1}>{label}</option>)}
          </select>
        </label>
        <Answer said={said} at={version.id} />
        <details className="mt-4">
          <summary className="cursor-pointer"><span className="link">The instructions the program was given</span></summary>
          <p className="mt-3 max-w-2xl whitespace-pre-line bg-sheet p-4 text-base">{version.prompt}</p>
        </details>
      </li>
    );
  }

  function details(photograph: Photograph) {
    const sentIn = photograph.createdBy === "public-family-contribution";
    const undecided = sentIn && ["submitted", "rejected"].includes(photograph.status);
    const noAi = sentIn && (photograph.aiProcessingConsent !== "granted" || !photograph.aiProcessingConsentWordingVersion || !Number.isFinite(Date.parse(photograph.aiProcessingConsentRecordedAt || "")));
    const onSite = photograph.status === "published";
    return (
      <section id="photograph" className="mt-14 scroll-mt-4 border-t-[3px] border-ink pt-6" aria-labelledby="photograph-name">
        <p className="gothic text-xl"><span className="marked">{where[photograph.status] || photograph.status}</span></p>
        <h2 id="photograph-name" tabIndex={-1} className="headline mt-2 text-5xl outline-none sm:text-6xl">{photograph.title}</h2>
        {(sentIn || photograph.contributorName) && (
          <p className="mt-3 max-w-[38rem] [overflow-wrap:anywhere]">
            Sent by {photograph.contributorName || "somebody who left no name"}{photograph.contributorRelationship ? `, ${photograph.contributorRelationship}` : ""}.{" "}
            {photograph.contributorContact && `Reach them at ${photograph.contributorContact}. `}
            {asked[photograph.restorationPreference || ""]}
          </p>
        )}
        <div className="mt-6 grid gap-x-14 gap-y-10 min-[900px]:grid-cols-2">
          <div>
            <a href={photograph.originalUrl} className="block">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img key={photograph.id} src={picture(photograph, 960)} alt={photograph.title} decoding="async" className="block h-auto w-full" />
            </a>
            <p className="mt-2 text-base text-lead [overflow-wrap:anywhere]">
              Tap it for the full picture. The original file is {photograph.originalName}
              {photograph.originalBytes ? `, ${photograph.originalBytes < 1048576 ? `${Math.ceil(photograph.originalBytes / 1024)} KB` : `${(photograph.originalBytes / 1048576).toFixed(1)} MB`}` : ""}.{" "}
              <a className="link text-ink" href={photograph.originalUrl} download>Save it to this device</a>
            </p>
          </div>
          <form key={photograph.id} className="max-w-2xl space-y-6" onChange={() => setEdited(true)} onSubmit={event => { event.preventDefault(); save(photograph, event.currentTarget); }}>
            <h3 className="headline text-4xl">What we know about it</h3>
            <Field name="title" label="What it shows" value={photograph.title} />
            <Field name="people" label="Who is in it" value={photograph.people} />
            <Field name="estimatedDate" label="When it was taken" value={photograph.estimatedDate || ""} hint="A guess is fine. Write “about 1950”." />
            <Field name="description" label="Where it came from" value={photograph.description} rows={4} hint="Who had it, what is written on the back, the story behind it." />
            <Field name="tags" label="Words to find it by" value={photograph.tags.join(", ")} hint="Put a comma between them." />
            <Field name="rights" label="Who may use it" value={photograph.rights || "Ask the family before using it"} />
            <div>
              <div className="flex flex-wrap gap-2">
                <button type="submit" className="button" disabled={busy}>Save</button>
                {photograph.status === "submitted" && (
                  <>
                    <button type="button" className="button button-marker" disabled={busy} onClick={event => save(photograph, event.currentTarget.form!, "private")}>Keep it</button>
                    <button type="button" className={quiet} disabled={busy} onClick={event => save(photograph, event.currentTarget.form!, "rejected")}>Don&rsquo;t use it</button>
                  </>
                )}
              </div>
              <Answer said={said} at="facts" />
            </div>
          </form>
        </div>

        <h3 className="headline mt-12 text-4xl">Showing it on the site</h3>
        {undecided ? (
          <p className="mt-3 max-w-[38rem]">{photograph.status === "rejected" ? "You decided not to use this one." : "Decide first whether to keep it, with the buttons above."}</p>
        ) : onSite ? (
          <>
            <p className="mt-3 max-w-[38rem]">Anybody can see it on <Link className="link" href={`/gallery/${photograph.id}`}>its own page</Link>. If you don&rsquo;t know who is in it, send that page to somebody who might.</p>
            <button type="button" className={`${quiet} mt-4`} disabled={busy} onClick={() => takeOff(photograph)}>Take it off the site</button>
          </>
        ) : (
          <>
            <label className="mt-3 flex max-w-2xl cursor-pointer items-start gap-3">
              <input type="checkbox" className="mt-1.5 size-6 shrink-0 accent-ink" checked={mayShow} onChange={event => setMayShow(event.target.checked)} />
              <span>We may show this photograph, and nothing private is written about it here.</span>
            </label>
            <button type="button" className="button button-marker mt-4" disabled={busy} onClick={() => show(photograph)}>Put it on the site</button>
          </>
        )}
        <Answer said={said} at="show" />

        {!undecided && (
          <details id="new-render" className="mt-12 scroll-mt-4" open={commissioning && photograph.id === initialImageId}>
            <summary className={`${quiet} cursor-pointer`}>AI versions{photograph.runs.length > 0 && `, ${photograph.runs.length}`}</summary>
            <p className="mt-5 max-w-[38rem]">
              A program can guess at a cleaner or coloured picture. The guess is not a photograph, and it can change a face. The original is never touched, and the site always says which is which.
            </p>
            {photograph.runs.length > 0 && <ul className="mt-8 space-y-12">{photograph.runs.map(version => versionOf(photograph, version))}</ul>}
            {sentIn && (
              <div className="mt-10 max-w-2xl">
                <h4 className="headline text-3xl">{noAi ? "The sender has not agreed to AI" : "The sender agreed to AI"}</h4>
                <label className="gothic mt-3 block text-xl" htmlFor="agreement">{noAi ? "If they have agreed since, how and when did they tell you?" : "If they changed their mind, how and when did they tell you?"}</label>
                <textarea id="agreement" rows={2} className="field mt-1 resize-y" value={agreement} onChange={event => setAgreement(event.target.value)} />
                <button
                  type="button"
                  className={`${quiet} mt-3`}
                  disabled={busy}
                  onClick={async () => {
                    if (agreement.trim().length < 5) return setSaid({ where: "agreement", text: "Write down how and when they told you.", wrong: true });
                    const answer = await send("agreement", "Saving", noAi ? "Saved. You can make AI versions of it now." : "Saved. No more AI versions, and the site shows only the original.", `/api/studio/images/${photograph.id}`, "PATCH", { aiProcessingConsent: noAi ? "granted" : "revoked", aiConsentEvidence: agreement });
                    if (answer) setAgreement("");
                  }}
                >
                  {noAi ? "They agreed" : "They changed their mind"}
                </button>
                <Answer said={said} at="agreement" />
              </div>
            )}
            {!noAi && (
              <div className="mt-10 max-w-2xl">
                <h4 className="headline text-3xl">Make a new one</h4>
                {hasKnownChildren(photograph.originalSha256) ? (
                  <p className="mt-3">There are children in this photograph, so it isn&rsquo;t sent to an AI service.</p>
                ) : canMakeVersions ? (
                  <>
                    <fieldset className="mt-4 space-y-3">
                      <legend className="sr-only">What the program should do</legend>
                      {kinds.map(option => (
                        <label key={option.id} className="flex cursor-pointer items-start gap-3">
                          <input type="radio" name="kind" className="mt-1.5 size-6 shrink-0 accent-ink" checked={kind === option.id} onChange={() => setKind(option.id)} />
                          <span><strong>{option.name}.</strong> {option.note}</span>
                        </label>
                      ))}
                    </fieldset>
                    <label className="gothic mt-6 block text-2xl" htmlFor="facts">Anything it should know (optional)</label>
                    <textarea id="facts" rows={2} className="field mt-1 resize-y" value={facts} onChange={event => setFacts(event.target.value)} aria-describedby="facts-hint" />
                    <p id="facts-hint" className="mt-1 text-base text-lead">Only what you are sure of, such as “keep the writing in the corner”.</p>
                    <label className="mt-5 flex cursor-pointer items-start gap-3">
                      <input type="checkbox" className="mt-1.5 size-6 shrink-0 accent-ink" checked={noChildren} onChange={event => setNoChildren(event.target.checked)} />
                      <span>There is no child in this photograph. If there is, it may not be sent.</span>
                    </label>
                    <button type="button" className="button mt-5" disabled={busy} onClick={() => make(photograph)}>Make an AI version</button>
                    <Answer said={said} at="make" />
                    <p className="mt-4 text-base text-lead">
                      This sends the photograph to OpenAI, whose program {RESTORATION_MODELS[PROGRAM].label} makes the picture. Nothing goes on the site until you put it there.
                    </p>
                    <details className="mt-3">
                      <summary className="cursor-pointer"><span className="link">Read the exact instructions first</span></summary>
                      <p className="mt-3 whitespace-pre-line bg-sheet p-4 text-base">{buildRestorationPrompt(kind, facts, RESTORATION_MODELS[PROGRAM].apiModel)}</p>
                    </details>
                  </>
                ) : (
                  <p className="mt-3">This is switched off at the moment.</p>
                )}
              </div>
            )}
          </details>
        )}
      </section>
    );
  }

  return (
    <main className="page pb-20 pt-6 sm:pt-10">
      <h1 className="headline text-6xl sm:text-8xl">The family&rsquo;s photographs</h1>
      <p className="mt-4 max-w-[38rem]">
        Only the family can see this page. A photograph stays here until you put it on the site, and the original is never changed.
      </p>
      <p className="mt-3 flex flex-wrap gap-x-7">
        <Link className="inline-flex min-h-11 items-center" href="/studio/memories"><span className="link">Memories people sent</span></Link>
        <a className="inline-flex min-h-11 items-center" href="/api/studio/export"><span className="link">Save a copy of every record</span></a>
        {/* A plain link: a Next one would be fetched ahead of time and sign the reader out. */}
        <a className="inline-flex min-h-11 items-center" href="/api/studio/session/logout?return_to=%2F"><span className="link">Sign out</span></a>
      </p>
      <p className="text-base text-lead [overflow-wrap:anywhere]">You are signed in as {displayName}.</p>

      <details className="mt-8">
        <summary className="button cursor-pointer">Add a photograph</summary>
        <form className="mt-6 max-w-2xl space-y-6" onSubmit={add}>
          <div>
            <label className="gothic block text-2xl" htmlFor="file">The photograph</label>
            <input id="file" name="file" type="file" accept="image/jpeg,image/png,image/webp" className="field mt-1 cursor-pointer" aria-describedby="file-hint" onChange={event => { const file = event.target.files?.[0]; setPreview(file ? URL.createObjectURL(file) : ""); }} />
            <p id="file-hint" className="mt-1 text-base text-lead">The best scan you have, up to 50 MB.</p>
            {preview && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt="The photograph you chose" className="mt-3 block h-auto max-h-80 w-auto max-w-full" />
            )}
          </div>
          <div>
            <label className="gothic block text-2xl" htmlFor="new-title">What it shows (optional)</label>
            <input id="new-title" name="title" className="field mt-1" />
          </div>
          <div>
            <button type="submit" className="button" disabled={busy}>Add it</button>
            <Answer said={said} at="add" />
          </div>
        </form>
      </details>

      <Answer said={said} at="list" />
      {said?.where === "list" && <button type="button" className="button mt-3" onClick={open}>Try again</button>}
      {!photographs && !said && <p className="mt-10" role="status">Opening the photographs</p>}
      {photographs?.length === 0 && <p className="mt-10">There are no photographs yet.</p>}
      {photographs && photographs.length > 0 && (
        <>
          <h2 className="headline mt-12 text-5xl">{photographs.length === 1 ? "One photograph" : `${photographs.length} photographs`}</h2>
          <p className="mt-2">Tap one to open it.</p>
          <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-4">
            {photographs.map(photograph => (
              <li key={photograph.id}>
                <button type="button" className="group block w-full cursor-pointer text-left" aria-pressed={photograph.id === chosenId} onClick={() => choose(photograph.id)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={picture(photograph, 480)}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className={`block aspect-square w-full object-cover outline-4 -outline-offset-4 ${photograph.id === chosenId ? "outline-marker" : "outline-transparent group-hover:outline-marker"}`}
                  />
                  <span className="gothic mt-2 block text-xl">{photograph.title}</span>
                  <span className="mt-1 block text-base text-lead">{where[photograph.status] || photograph.status}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      {photographs && chosenId && !chosen && <p role="alert" className="mt-10 max-w-2xl border-l-[6px] border-ink bg-marker p-4">That photograph is not here any more. Choose another one.</p>}
      {chosen && details(chosen)}
    </main>
  );
}
