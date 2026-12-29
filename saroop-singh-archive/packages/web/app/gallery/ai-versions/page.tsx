import type { Metadata } from "next";
import Link from "next/link";
import { displayUrl } from "@/lib/photograph-display";
import { listPublicGalleryRecords } from "@/lib/public-gallery";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Versions made with AI",
  description: "Computer-made versions of the family's photographs, kept apart from the originals.",
  alternates: { canonical: "/gallery/ai-versions" },
  robots: { index: false, follow: true },
};

export default async function AiVersionsPage() {
  const records = (await listPublicGalleryRecords()).filter(record => record.studies.length > 0);
  return (
    <main className="page pb-20 pt-6 sm:pt-10">
      <h1 className="headline max-w-4xl text-6xl sm:text-8xl">These are not photographs</h1>
      <p className="mt-4 max-w-[38rem]">
        An AI program was given each original and asked for a cleaner or coloured version. It invents what it can&rsquo;t see,
        faces included. Please don&rsquo;t use them to recognise anyone, or pass them on as the real thing. Nothing in his
        story uses them.
      </p>
      {records.length === 0 && <p className="mt-10">There are none on show at the moment.</p>}
      {records.map(record => (
        <section key={record.id} id={record.id} className="mt-14 scroll-mt-4 border-t-[3px] border-ink pt-5" aria-label={record.title}>
          <div className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] sm:items-start">
            <figure>
              <Link href={`/gallery/${record.id}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={displayUrl(record, 480)} alt={record.title} loading="lazy" decoding="async" className="block h-auto w-full" />
              </Link>
              <figcaption className="gothic mt-2 text-xl"><span className="marked">The original</span></figcaption>
            </figure>
            <details>
              <summary className="button cursor-pointer">Show {record.studies.length === 1 ? "the AI version" : `the ${record.studies.length} AI versions`}</summary>
              <ul className="mt-5 grid gap-6 min-[1100px]:grid-cols-2">
                {record.studies.map((study, index) => (
                  <li key={study.id}>
                    <figure>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={study.url} alt={`AI version ${index + 1} of: ${record.title}`} loading="lazy" decoding="async" className="block h-auto w-full bg-sheet" />
                      <figcaption className="mt-2 text-base">
                        <span className="gothic text-xl">Made with AI.</span> {study.provenance === "recovered-historical" ? "Nobody kept a note of which program or instructions made it." : `Program: ${study.model}.`}
                      </figcaption>
                    </figure>
                  </li>
                ))}
              </ul>
            </details>
          </div>
        </section>
      ))}
    </main>
  );
}
