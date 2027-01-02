import type { Metadata } from "next";
import Link from "next/link";
import { ArchiveQr } from "@/components/archive-qr";
import { ShareLink, WhatsAppLink } from "@/components/share-family";
import { SITE_ORIGIN } from "@/lib/site";
import { PrintCard } from "./print-card";

export const metadata: Metadata = {
  title: "Family day",
  description: "Bring one photograph, name one person, tell one story. Everything for a family day about Saroop Singh.",
  alternates: { canonical: "/family-day" },
};

const invitation = "Bring one photograph. Name one person. Tell one story. We are collecting what the family still knows about Saroop Singh, the runner:";

const kit = [
  ["A photograph", "Front and back. Names and dates are often on the back.", "/contribute", "Send photographs"],
  ["A name", "Who is in the picture, and how you know.", "/mysteries", "See who has no name yet"],
  ["A voice", "A short memory, in any language.", "/remember?kind=voice", "Record it"],
] as const;

export default function FamilyDayPage() {
  return (
    <main className="family-day">
      <header className="opening">
        <div className="page">
          <h1 className="grand">Bring one photograph. Name one person. Tell <em>one story.</em></h1>
          <p className="premiere-lead">
            An invitation to the family. Everything begins on a phone, with no account, and nothing appears on this site until
            the family has looked at it.
          </p>
          <p className="film-buttons">
            <WhatsAppLink path="/family-day" label="Invite by WhatsApp" text={invitation} className="button button-marker" />
            <ShareLink path="/family-day" label="Send it another way" text={invitation} className="button film-quiet" />
          </p>
        </div>
      </header>
      <div className="page space-y-16 pb-20 pt-10 sm:pt-14">
        <section aria-labelledby="kit">
          <h2 id="kit" className="headline text-4xl sm:text-6xl">What to bring</h2>
          <ul className="mt-6 grid gap-x-10 gap-y-8 sm:grid-cols-3">
            {kit.map(([title, words, href, label]) => (
              <li key={title} className="border-t-[3px] border-ink pt-4">
                <h3 className="headline text-4xl">{title}</h3>
                <p className="mt-2">{words}</p>
                <Link href={href} className="mt-2 inline-flex min-h-11 items-center"><span className="link">{label}</span></Link>
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="screen" className="border-t-[3px] border-ink pt-6">
          <h2 id="screen" className="headline text-4xl sm:text-6xl">Everyone in one room?</h2>
          <p className="mt-3 max-w-[36rem]">
            Put the film on the large screen. The opening page shows a code to scan, and counts the names, stories, voices and
            photographs as they come in.
          </p>
          <Link href="/premiere" className="button button-marker mt-5">Open the big-screen page</Link>
        </section>
        <section aria-labelledby="card" className="border-t-[3px] border-ink pt-6">
          <h2 id="card" className="headline text-4xl sm:text-6xl">A card for the table</h2>
          <p className="mt-3">Print it on one sheet. The code opens the page for a memory.</p>
          <PrintCard />
          <div className="family-card mt-7">
            <p className="gothic text-2xl">Saroop Singh, the runner</p>
            <p className="headline mt-4 text-6xl sm:text-8xl">Memory still lives with you.</p>
            <p className="mt-5 text-xl">Bring one photograph. Name one person. Tell one story.</p>
            <ArchiveQr value={`${SITE_ORIGIN}/remember`} label="No account. The family reads it first." size={220} />
            <p className="gothic mt-5 text-2xl">{new URL(SITE_ORIGIN).host}/remember</p>
          </div>
        </section>
      </div>
    </main>
  );
}
