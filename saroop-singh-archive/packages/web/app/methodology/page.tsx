import type { Metadata } from "next";
import Link from "next/link";
import { Part } from "@/components/part";

export const metadata: Metadata = {
  title: "How we know",
  description: "What counts as a source in this archive, where the originals are, what may be done to a photograph, and how to cite a page.",
  alternates: { canonical: "/methodology" },
};

const principles = [
  ["The source is always there to see", "Every clipping opens its scan, next to the words typed out from it. If the two disagree, trust the scan."],
  ["A picture made with AI is never evidence", "Versions made with AI sit beside the photograph they came from, and each says what it is. The film shows two, each with its label, and then the newspaper’s own picture again."],
  ["What we don’t know stays in view", "Missing dates, names that could be two people and scans that stop halfway are written down, not filled in."],
] as const;

const intents = [
  ["Clean and preserve", "Dust, scratches, fading. Nothing is added and nothing is coloured."],
  ["Repair damage", "Tears and missing paper, filled in only from what stands around them."],
  ["Make it clearer", "Haze and flat greys are lifted. No new detail is drawn."],
  ["Explore colour", "A guess at the colours. It is never called the real colour."],
] as const;

export default function MethodologyPage() {
  return (
    <main>
      <header className="opening">
        <div className="page">
          <h1 className="grand">Evidence first. Enhancement second.</h1>
          <p className="premiere-lead">
            What the newspapers and the photographs show comes first. What was typed out, cleaned or made later is kept apart
            from it.
          </p>
        </div>
      </header>
      <div className="page space-y-12 pb-20 pt-10 sm:pt-14">
        <ul className="grid gap-x-10 gap-y-8 min-[900px]:grid-cols-3">
          {principles.map(([title, words]) => (
            <li key={title} className="border-t-[3px] border-ink pt-4">
              <h2 className="headline text-3xl sm:text-4xl">{title}</h2>
              <p className="mt-3">{words}</p>
            </li>
          ))}
        </ul>
        <Part id="originals" title="Where are the originals?">
          <p>
            Not here. This archive holds digital copies only: scans of family photographs, two pictures of him cut from
            newspaper pages, and the newspaper library&rsquo;s scans of the clippings.
          </p>
          <p>
            We have no list of who keeps the paper prints, and no picture of the back of any of them. Names and dates are often
            written there. If you have a print, please photograph both sides.
          </p>
          <Link href="/contribute" className="button button-marker">Send photographs</Link>
        </Part>
        <Part id="intents" title="What may be done to a photograph">
          <p>
            Nothing, unless the person who sends it says yes. Then the family can ask for one of four things. The original is
            kept as it came, and nobody sees the result until the family has compared the two.
          </p>
          <dl className="space-y-4">
            {intents.map(([title, words]) => (
              <div key={title}>
                <dt className="headline text-3xl">{title}</dt>
                <dd>{words}</dd>
              </div>
            ))}
          </dl>
          <p>
            The versions already on show are older and go further: some put him in another place or another shirt. They stay
            because the family made them, each with its label.
          </p>
        </Part>
        <Part id="cite" title="How to cite a page">
          <p>Give the headline, the newspaper, the date and page if we have them, then the archive, the address and the day you read it.</p>
          <p className="bg-sheet p-4 sm:p-5">
            &ldquo;Sikh Runner&rsquo;s State Record For Half-Mile.&rdquo; <em>The Straits Times</em>, 19 July 1937, page 15.
            Saroop Singh Archive, the address of the page, read on 2 January 2027.
          </p>
          <p>Is it always the same man? <Link className="link" href="/about#same">How sure we are, year by year</Link>.</p>
        </Part>
      </div>
    </main>
  );
}
