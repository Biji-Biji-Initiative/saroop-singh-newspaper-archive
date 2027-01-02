import type { Metadata } from "next";
import Link from "next/link";
import { namesOf, plainTitle, severalPeople, writtenAbout } from "@/lib/photograph-display";
import { listPublicGalleryRecords } from "@/lib/public-gallery";
import { inViewingOrder, isPrinted } from "@/lib/viewer-photographs";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Unanswered questions",
  description: "Photographs without names and questions the clippings leave open. Somebody in the family may know.",
  alternates: { canonical: "/mysteries" },
  // Nobody has confirmed who is in the family photographs, so search engines are asked to leave them out.
  robots: { index: false, follow: true },
};

const questions = [
  ["Did he run for the Malayan title in 1937?", "A columnist called him “a strong opponent” for the man who held the Malayan record. We have no result.", "/timeline#malayan-1937"],
  ["When was the photograph with M. Thomas taken?", "The clipping carries no date.", "/people/m-thomas"],
  ["Where was he in the war?", "The archive holds no clipping from 1941 to 1948.", "/#silence"],
  ["Did he play hockey?", "A Saroop Singh scored in 1953 and 1954. It could be another man.", "/timeline#hockey-1953"],
  ["What was his work on the railway?", "He won two races at its sports in 1937 and was its champion in 1940. No clipping says what he did there.", "/timeline#railway-1940"],
  ["Where was he born, and when did he die?", "No clipping says.", ""],
] as const;

export default async function MysteriesPage() {
  const records = inViewingOrder(await listPublicGalleryRecords());
  const unnamed = records.filter(record => !isPrinted(record) && !writtenAbout(record).people && !(namesOf(record) && !severalPeople(record)));
  return (
    <main className="premiere page pb-24 pt-7 sm:pt-16">
      <h1 className="grand grand-line">Not everything unknown is lost.</h1>
      <p className="premiere-lead">
        You may know a face, a room or the handwriting on the back. Tell the family, and they look into it before anything
        changes here.
      </p>
      {unnamed.length > 0 && (
        <section aria-labelledby="who">
          <h2 id="who" className="mt-14 font-grand text-4xl sm:text-6xl">Who is this?</h2>
          <ul className="mt-6 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {unnamed.map(record => {
              const size = record.display?.find(item => item.width >= 600) || record.display?.at(-1);
              return (
                <li key={record.id}>
                  <Link href={`/gallery/${record.id}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={size?.src || record.originalImageUrl} width={size?.width} height={size?.height} alt={record.title} loading="lazy" decoding="async" className="aspect-[4/5] w-full rounded object-cover object-top" />
                  </Link>
                  <h3 className="mt-4 font-grand text-3xl leading-none">{plainTitle(record)}</h3>
                  <Link href={`/remember?photo=${record.id}`} className="button button-marker mt-4">I recognise someone</Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      <section aria-labelledby="papers">
        <h2 id="papers" className="mt-16 font-grand text-4xl sm:text-6xl">What the papers leave open</h2>
        <ul className="mt-6 grid gap-x-14 min-[900px]:grid-cols-2">
          {questions.map(([question, known, where]) => (
            <li key={question} className="border-t border-gold/25 py-5">
              <h3 className="font-grand text-3xl leading-none">{question}</h3>
              <p className="mt-2 text-ash">{known} {where && <Link className="link text-cream" href={where}>Look at it</Link>}</p>
            </li>
          ))}
        </ul>
        <Link href="/remember" className="button button-marker mt-8">I know something</Link>
      </section>
    </main>
  );
}
