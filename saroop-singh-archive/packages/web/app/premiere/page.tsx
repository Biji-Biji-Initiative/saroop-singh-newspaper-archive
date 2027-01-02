import type { Metadata } from "next";
import Link from "next/link";
import { ArchiveQr } from "@/components/archive-qr";
import { SITE_ORIGIN } from "@/lib/site";
import { BeginFilm, LiveTotals } from "./live-totals";

export const metadata: Metadata = { title: "Tonight, the record comes home", robots: { index: false, follow: false } };

export default function PremierePage() {
  return (
    <main className="premiere page grid gap-12 pb-16 pt-8 min-[900px]:min-h-[calc(100svh-3.5rem)] min-[900px]:content-center min-[900px]:pt-12">
      <div className="grid gap-10 min-[900px]:grid-cols-[minmax(0,1fr)_auto] min-[900px]:items-center min-[900px]:gap-16">
        <div>
          <h1 className="grand">Tonight, the record <em>comes home.</em></h1>
          <p className="premiere-lead">
            Watch his story together on the large screen. Then scan the code and give the family a name, a photograph or your
            voice.
          </p>
          <p className="film-buttons">
            <BeginFilm />
            <Link href="/family-day" className="button film-quiet">Invite the family</Link>
          </p>
        </div>
        <div className="justify-self-center">
          <ArchiveQr value={`${SITE_ORIGIN}/remember`} label="No account, any language. The family reads it first." size={260} />
        </div>
      </div>
      <LiveTotals />
    </main>
  );
}
