import type { Metadata } from "next";
import Link from "next/link";
import { PHOTOGRAPH_PAIR_WIDTH, PHOTOGRAPH_WIDTH, displaySizes } from "@/lib/photograph-display";
import { listPublicGalleryRecords, type PublicGalleryRecord } from "@/lib/public-gallery";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Photographs",
  description: "The family's photographs and the two newspaper pictures of Saroop Singh. Most of the people in them have not been named.",
  alternates: { canonical: "/gallery" },
  // Nobody has confirmed who is in the family photographs, so search engines are asked to leave them out.
  robots: { index: false, follow: true },
};

function Photograph({ record, paired }: { record: PublicGalleryRecord; paired?: boolean }) {
  const sizes = displaySizes(record.original.sha256);
  const largest = sizes?.[sizes.length - 1];
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={largest?.src || record.originalImageUrl}
      srcSet={sizes?.map(size => `${size.src} ${size.width}w`).join(", ")}
      sizes={paired ? PHOTOGRAPH_PAIR_WIDTH : PHOTOGRAPH_WIDTH}
      width={largest?.width || record.original.width || undefined}
      height={largest?.height || record.original.height || undefined}
      alt={record.title}
      loading={paired ? "eager" : "lazy"}
      fetchPriority={paired ? "high" : undefined}
      decoding="async"
      className="block h-auto w-full"
    />
  );
}

/** What we would ask somebody who was there. The catalogue's own title stays as the description of the picture. */
const question = (title: string) => (/group|couple|family/i.test(title) ? "Who are they?" : /\bman\b/i.test(title) ? "Who is he?" : "Who is this?");

export default async function GalleryPage() {
  const records = (await listPublicGalleryRecords()).filter(record => !record.sourceProvenance.startsWith("derived crop"));
  const fromNewspapers = records.filter(record => /newspaper|straits times/i.test(record.sourceProvenance));
  // One or two faces are easier to name than a crowd, so the group portraits come last.
  const fromFamily = records
    .filter(record => !fromNewspapers.includes(record))
    .sort((a, b) => Number(/group/i.test(a.title)) - Number(/group/i.test(b.title)));
  const hasVersions = records.some(record => record.studies.length > 0);

  return (
    <main className="page pb-20 pt-6 sm:pt-10">
      <h1 className="headline max-w-5xl text-6xl sm:text-8xl">Him, and the people nobody has named</h1>

      {fromNewspapers.length > 0 && (
        <section className="mt-6" aria-labelledby="printed">
          <h2 id="printed" className="sr-only">Newspaper photographs of Saroop Singh</h2>
          <p className="max-w-[38rem]">This is Saroop Singh. The newspapers printed his name under both pictures.</p>
          <ul className="mt-6 grid grid-cols-2 items-start gap-x-4 gap-y-10 sm:gap-x-14">
            {fromNewspapers.map(record => (
              <li key={record.id}>
                <Link href={`/gallery/${record.id}`} className="block"><Photograph record={record} paired /></Link>
                <h3 className="headline mt-3 text-2xl sm:text-4xl">{record.title.replace(" — ", ", ")}</h3>
                <p className="mt-1 text-base">{record.date === "Publication date not visible" ? "No date on the clipping" : record.date}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-14 border-t-[3px] border-ink pt-6 sm:mt-20" aria-labelledby="unnamed">
        <h2 id="unnamed" className="headline text-5xl sm:text-7xl">Do you know anyone here?</h2>
        <p className="mt-4 max-w-[38rem]">
          These came down through the family without names or dates. Nobody has yet said that Saroop Singh is in any of them.
          If you recognise a face, please tell us.
        </p>
        {fromFamily.length === 0 && <p className="mt-10">The family&rsquo;s photographs are not on show at the moment.</p>}
        <ul className="mt-8 grid gap-x-14 gap-y-14 min-[900px]:grid-cols-2 min-[900px]:items-start">
          {fromFamily.map(record => (
            <li key={record.id}>
              <Link href={`/gallery/${record.id}`} className="block"><Photograph record={record} /></Link>
              {record.identityTags.length > 0 ? (
                <h3 className="headline mt-4 text-3xl sm:text-4xl">{record.identityTags.map(tag => tag.name).join(", ")}</h3>
              ) : (
                <h3 className="headline mt-4 text-3xl sm:text-4xl">{question(record.title)}</h3>
              )}
              <p className="mt-3"><Link className="button" href={`/remember?photo=${record.id}`}>I know someone here</Link></p>
            </li>
          ))}
        </ul>
      </section>

      {hasVersions && (
        <p className="doubt mt-16 max-w-[38rem]">
          Some of these also have versions made with AI, which are guesses and not photographs. They are kept apart, on{" "}
          <Link className="link" href="/gallery/ai-versions">their own page</Link>.
        </p>
      )}
    </main>
  );
}
