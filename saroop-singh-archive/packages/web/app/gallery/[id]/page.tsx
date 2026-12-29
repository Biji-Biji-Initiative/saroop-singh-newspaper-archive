import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Cutting, SourceLinks } from "@/components/clipping";
import { PictureViewer } from "@/components/picture-viewer";
import { cropBySlug } from "@/data/knowledge/chapters";
import { getArticleBySlug } from "@/lib/articles";
import { PHOTOGRAPH_WIDTH, clippingOf, displaySizes, headingOf, namesOf, severalPeople, whichIsHe, writtenAbout } from "@/lib/photograph-display";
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
  return { title: headingOf(record), description: record.description, alternates: { canonical: `/gallery/${id}` }, robots: { index: false, follow: true } };
}

export default async function PhotographPage({ params }: Props) {
  const { id } = await params;
  const record = await getPublicGalleryRecord(id);
  if (!record) notFound();
  const sizes = displaySizes(record.original.sha256);
  const largest = sizes?.[sizes.length - 1];
  const printed = /newspaper|straits times/i.test(record.sourceProvenance);
  const slug = clippingOf(record.original.sha256);
  const clipping = slug ? await getArticleBySlug(slug) : null;
  const caption = slug ? cropBySlug[slug] : undefined;
  const who = whichIsHe(record.original.sha256);
  const written = writtenAbout(record);
  const people = (written.people || namesOf(record)).replace(/\.$/, "");
  const someStillUnnamed = severalPeople(record) && !written.people;
  const rights = /not yet determined/i.test(record.rights) ? "" : /permission required/i.test(record.rights) ? "Ask the family before using it." : record.rights;

  return (
    <main className="page pb-20 pt-6 sm:pt-10">
      <p className="gothic text-xl"><Link className="inline-flex min-h-11 items-center" href="/gallery"><span className="link">All the photographs</span></Link></p>
      <h1 className="headline mt-1 max-w-4xl text-5xl sm:text-7xl">{headingOf(record)}</h1>
      <div className="mt-7 grid gap-10 min-[900px]:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] min-[900px]:items-start">
        <PictureViewer
          src={largest?.src || record.originalImageUrl}
          width={largest?.width || record.original.width || 1200}
          height={largest?.height || record.original.height || 900}
          openLabel="See it full screen"
          alt={record.title}
        >
          <span className="relative block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={largest?.src || record.originalImageUrl}
              srcSet={sizes?.map(size => `${size.src} ${size.width}w`).join(", ")}
              sizes={PHOTOGRAPH_WIDTH}
              width={largest?.width || record.original.width || undefined}
              height={largest?.height || record.original.height || undefined}
              alt=""
              fetchPriority="high"
              className="block h-auto w-full"
            />
            {record.identityTags.map(tag => tag.anchorX !== null && tag.anchorY !== null && (
              <span
                key={tag.id}
                // Under the face that was tapped, not over it.
                className="gothic pointer-events-none absolute mt-5 -translate-x-1/2 whitespace-nowrap bg-marker px-1.5 text-base leading-tight sm:mt-9 sm:text-lg"
                style={{ left: `${tag.anchorX / 100}%`, top: `${tag.anchorY / 100}%` }}
              >
                {tag.name}
              </span>
            ))}
          </span>
        </PictureViewer>
        <div>
          {who && <p className="mb-6">{who}</p>}
          {clipping && caption ? (
            <>
              <p className="gothic mb-2 text-xl">What was printed under it</p>
              <Link href={`/articles/${clipping.slug}`} className="cutting"><Cutting crop={caption} eager /></Link>
              <div className="mt-2"><SourceLinks articles={[clipping]} /></div>
            </>
          ) : printed ? (
            <p>{record.description}</p>
          ) : people || written.date || written.story ? (
            <div className="space-y-4">
              {people && <p>{someStillUnnamed ? "Named so far" : "Named by the family"}: {people}.{someStillUnnamed && " Do you know anybody else here?"}</p>}
              {written.date && <p>When it was taken: {written.date.replace(/\.$/, "")}.</p>}
              {written.story && <p className="whitespace-pre-line">{written.story}</p>}
              {!written.date && !written.story && <p>Nobody has written down where it was taken or when. We don&rsquo;t know who has the print.</p>}
            </div>
          ) : (
            <p>Nobody has written down who is in it, where it was taken or when. We don&rsquo;t know who has the print.</p>
          )}
          <p className="mt-5">
            <Link className="button button-marker" href={`/remember?photo=${record.id}`}>{printed ? "Add what you know" : "I know someone here"}</Link>
          </p>
          {rights && <p className="mt-6 text-base text-lead">{rights}</p>}
          <p className="mt-1 text-base">
            <a className="inline-flex min-h-11 items-center" href={record.originalImageUrl} download><span className="link">Download the original file</span></a>, {Math.max(1, Math.round(record.original.bytes / 1024))} KB
          </p>
          {record.studies.length > 0 && (
            <p className="doubt mt-8">
              {record.studies.length === 1
                ? "There is also a version of this one made with AI. It is a guess, not a photograph."
                : `There are also ${record.studies.length} versions of this one made with AI. They are guesses, not photographs.`}{" "}
              <Link className="link" href={`/gallery/ai-versions#${record.id}`}>See {record.studies.length === 1 ? "it on its" : "them on their"} own page</Link>.
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
