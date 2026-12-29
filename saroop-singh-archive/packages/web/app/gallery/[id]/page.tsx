import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { displaySizes } from "@/lib/photograph-display";
import { getPublicGalleryRecord, listPublicGalleryRecords } from "@/lib/public-gallery";

export const revalidate = 3600;

type Props = { params: Promise<{ id: string }> };

export async function generateStaticParams() {
  return (await listPublicGalleryRecords()).map(record => ({ id: record.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const record = await getPublicGalleryRecord(id);
  if (!record) return { title: "Photograph not found", robots: { index: false, follow: false } };
  return { title: record.title, description: record.description, alternates: { canonical: `/gallery/${id}` }, robots: { index: false, follow: true } };
}

export default async function PhotographPage({ params }: Props) {
  const { id } = await params;
  const record = await getPublicGalleryRecord(id);
  if (!record) notFound();
  const sizes = displaySizes(record.original.sha256);
  const largest = sizes?.[sizes.length - 1];
  const printed = /newspaper|straits times/i.test(record.sourceProvenance);

  return (
    <main className="page pb-20 pt-6 sm:pt-10">
      <p className="gothic text-xl"><Link className="inline-flex min-h-11 items-center" href="/gallery"><span className="link">All the photographs</span></Link></p>
      <h1 className="headline mt-1 max-w-4xl text-5xl sm:text-7xl">{record.title.replace(" — ", ", ")}</h1>
      <div className="mt-7 grid gap-10 min-[900px]:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] min-[900px]:items-start">
        <div className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={largest?.src || record.originalImageUrl}
            srcSet={sizes?.map(size => `${size.src} ${size.width}w`).join(", ")}
            sizes="(min-width: 900px) 48rem, 100vw"
            width={largest?.width || record.original.width || undefined}
            height={largest?.height || record.original.height || undefined}
            alt={record.title}
            className="block h-auto w-full"
          />
          {record.identityTags.map(tag => tag.anchorX !== null && tag.anchorY !== null && (
            <span
              key={tag.id}
              className="gothic pointer-events-none absolute -translate-x-1/2 bg-marker px-1.5 text-lg"
              style={{ left: `${tag.anchorX / 100}%`, top: `${tag.anchorY / 100}%` }}
            >
              {tag.name}
            </span>
          ))}
        </div>
        <div>
          {record.identityTags.length > 0 ? (
            <p>Named by the family: {record.identityTags.map(tag => tag.name).join(", ")}.</p>
          ) : printed ? (
            <p>{record.description}</p>
          ) : (
            <p>Nobody has written down who this is, where it was taken or when. The archive doesn&rsquo;t know who holds the print.</p>
          )}
          <p className="mt-5">
            <Link className="button button-marker" href={`/remember?photo=${record.id}`}>{printed ? "Add what you know" : "I know someone here"}</Link>
          </p>
          <p className="mt-6 text-base text-lead">{record.rights}</p>
          <p className="mt-3 text-base">
            <a className="link" href={record.originalImageUrl} download>Download the original file</a>, {Math.max(1, Math.round(record.original.bytes / 1024))} KB
          </p>
          {record.studies.length > 0 && (
            <p className="doubt mt-8">
              There are also {record.studies.length} versions of this one made with AI. They are guesses, not photographs.{" "}
              <Link className="link" href={`/gallery/ai-versions#${record.id}`}>See them on their own page</Link>.
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
