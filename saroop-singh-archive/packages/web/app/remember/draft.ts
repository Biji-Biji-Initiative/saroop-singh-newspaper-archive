/** What was typed and not yet sent. It stays in this browser tab, so looking at another page loses nothing. */
export type Draft = { fields: Record<string, string>; anchor: { x: number; y: number } | null };

/** Who is writing stays the same from one memory to the next. The rest belongs to what the memory is about. */
const WHO = ["claimantName", "relationship", "contact"];
const ABOUT = ["proposedName", "positionDescription", "story", "showing"];

const address = (about: string) => `memory-draft:${about}`;

function read(about: string): Draft {
  try {
    return { fields: {}, anchor: null, ...JSON.parse(window.sessionStorage.getItem(address(about)) || "{}") };
  } catch {
    return { fields: {}, anchor: null };
  }
}

function write(about: string, draft: Draft) {
  try {
    window.sessionStorage.setItem(address(about), JSON.stringify(draft));
  } catch {
    // A browser that keeps nothing can still send a memory.
  }
}

export function keepDraft(about: string, form: HTMLFormElement, anchor: Draft["anchor"]) {
  const typed = new FormData(form);
  // A box that isn't on the page at the moment keeps what was in it.
  const present = (names: string[]) => Object.fromEntries(names.filter(name => typed.has(name)).map(name => [name, String(typed.get(name))]));
  write("who", { fields: { ...read("who").fields, ...present(WHO) }, anchor: null });
  write(`about ${about}`, { fields: { ...read(`about ${about}`).fields, ...present(ABOUT) }, anchor });
}

export function keptDraft(about: string): Draft {
  const memory = read(`about ${about}`);
  return { fields: { ...read("who").fields, ...memory.fields }, anchor: memory.anchor };
}

/** After sending, only the name stays, for somebody who knows more than one face. */
export function dropDraft(about: string) {
  write(`about ${about}`, { fields: {}, anchor: null });
  hold({ file: null, voice: null });
}

/** A photograph or a recording can't be written down, so it is held for as long as the site stays open. */
export const held: { about: string; file: File | null; voice: Blob | null } = { about: "", file: null, voice: null };

export function hold(what: Partial<typeof held>) {
  Object.assign(held, what);
}
