import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Cutting, SourceLinks } from "@/components/clipping";
import { OpenPicture, PhotographViewer } from "@/components/photograph-viewer";
import { VersionStrip } from "@/components/version-strip";
import { cropBySlug } from "@/data/knowledge/chapters";
import { getArticleBySlug } from "@/lib/articles";
import { PHOTOGRAPH_WIDTH, clippingOf, displaySizes, headingOf, namesOf, severalPeople, whichIsHe, writtenAbout } from "@/lib/photograph-display";
import { getPublicGalleryRecord, listPublicGalleryRecords } from "@/lib/public-gallery";
import { forViewer, inViewingOrder, isPrinted } from "@/lib/viewer-photographs";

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
  const records = inViewingOrder(await listPublicGalleryRecords());
  const record = records.find(item => item.id === id);
  if (!record) notFound();
  const photographs = records.map(forViewer);
  const photograph = photographs[records.indexOf(record)];
  const sizes = displaySizes(record.original.sha256);
  const largest = sizes?.[sizes.length - 1];
  const printed = isPrinted(record);
  const slug = clippingOf(record.original.sha256);
  const clipping = slug ? await getArticleBySlug(slug) : null;
  const caption = slug ? cropBySlug[slug] : undefined;
  const who = whichIsHe(record.original.sha256);
  const written = writtenAbout(record);
  const people = (written.people || namesOf(record)).replace(/\.$/, "");
  const someStillUnnamed = severalPeople(record) && !written.people;
  const rights = /not yet determined/i.test(record.rights) ? "" : /permission required/i.test(record.rights) ? "Ask the family before using it." : record.rights;

  return (
    <main className="premiere page pb-24 pt-6 sm:pt-10">
      <PhotographViewer photographs={photographs}>
      <p><Link className="inline-flex min-h-11 items-center" href="/gallery"><span className="link">All the photographs</span></Link></p>
      <h1 className="grand mt-2">{headingOf(record)}</h1>
      <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-10 min-[900px]:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] min-[900px]:items-start">
        <div>
        <OpenPicture photograph={record.id} className="plate" label={`Open full screen: ${record.title}`}>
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
              <b
                key={tag.id}
                // Under the face that was tapped, not over it.
                className="gothic pointer-events-none absolute mt-5 -translate-x-1/2 whitespace-nowrap bg-marker px-1.5 text-base leading-tight sm:mt-9 sm:text-lg"
                style={{ left: `${tag.anchorX / 100}%`, top: `${tag.anchorY / 100}%` }}
              >
                {tag.name}
              </b>
            ))}
          </span>
        </OpenPicture>
        <VersionStrip photograph={photograph} />
        </div>
        <div>
          {who && <p className="mb-6">{who}</p>}
          {clipping && caption ? (
            <>
              <p className="mb-2">What was printed under it</p>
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
              The first picture is the original. The {record.studies.length === 1 ? "other was" : `${record.studies.length} others were`} made from it
              on a computer, and each says how. An AI version guesses at what it can&rsquo;t see, faces too.
            </p>
          )}
        </div>
      </div>
      </PhotographViewer>
    </main>
  );
}
