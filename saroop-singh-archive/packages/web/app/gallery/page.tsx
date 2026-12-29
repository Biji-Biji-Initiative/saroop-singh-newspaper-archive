import type { Metadata } from "next";
import Link from "next/link";
import { displaySizes } from "@/lib/photograph-display";
import { listPublicGalleryRecords, type PublicGalleryRecord } from "@/lib/public-gallery";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Photographs",
  description: "The family's photographs and the two newspaper pictures of Saroop Singh. Most of the people in them have not been named.",
  alternates: { canonical: "/gallery" },
  // Nobody has confirmed who is in the family photographs, so search engines are asked to leave them out.
  robots: { index: false, follow: true },
};

function Photograph({ record, eager }: { record: PublicGalleryRecord; eager?: boolean }) {
  const sizes = displaySizes(record.original.sha256);
  const largest = sizes?.[sizes.length - 1];
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={largest?.src || record.originalImageUrl}
      srcSet={sizes?.map(size => `${size.src} ${size.width}w`).join(", ")}
      sizes="(min-width: 900px) 38rem, 100vw"
      width={largest?.width || record.original.width || undefined}
      height={largest?.height || record.original.height || undefined}
      alt={record.title}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      className="block h-auto w-full"
    />
  );
}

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
      <h1 className="headline max-w-5xl text-6xl sm:text-8xl">Do you know the people in these photographs?</h1>
      <p className="mt-4 max-w-[38rem]">
        They came down through the family without names or dates. Nobody has yet said that Saroop Singh is in any of them. If
        you recognise a face, tap the photograph.
      </p>

      {fromFamily.length === 0 && <p className="mt-10">The family&rsquo;s photographs are not on show at the moment.</p>}
      <ul className="mt-10 grid gap-x-14 gap-y-14 min-[900px]:grid-cols-2 min-[900px]:items-start">
        {fromFamily.map((record, index) => (
          <li key={record.id}>
            <Link href={`/gallery/${record.id}`} className="block"><Photograph record={record} eager={index === 0} /></Link>
            <h2 className="headline mt-4 text-3xl sm:text-4xl">{record.title}</h2>
            {record.identityTags.length > 0 && <p className="mt-1">Named by the family: {record.identityTags.map(tag => tag.name).join(", ")}.</p>}
            <p className="mt-3"><Link className="button" href={`/remember?photo=${record.id}`}>I know someone here</Link></p>
          </li>
        ))}
      </ul>

      {fromNewspapers.length > 0 && (
        <section className="mt-20 border-t-[3px] border-ink pt-6" aria-labelledby="printed">
          <h2 id="printed" className="headline text-5xl sm:text-7xl">The two pictures we are sure of</h2>
          <p className="mt-4 max-w-[38rem]">Both were printed in newspapers, with his name underneath.</p>
          <ul className="mt-8 grid gap-x-14 gap-y-12 sm:grid-cols-2 sm:items-start">
            {fromNewspapers.map(record => (
              <li key={record.id}>
                <Link href={`/gallery/${record.id}`} className="block"><Photograph record={record} /></Link>
                <h3 className="headline mt-4 text-3xl">{record.title.replace(" — ", ", ")}</h3>
                <p className="mt-1">{record.date === "Publication date not visible" ? "Date not printed on the cutting" : record.date}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {hasVersions && (
        <p className="doubt mt-16 max-w-[38rem]">
          Some of these also have versions made with AI, which are guesses and not photographs. They are kept apart, on{" "}
          <Link className="link" href="/gallery/ai-versions">their own page</Link>.
        </p>
      )}
    </main>
  );
}
