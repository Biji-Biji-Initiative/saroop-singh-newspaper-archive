import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ClippingRows, unbroken, withFifths } from "@/components/clipping";
import { life, milePhotograph, milePhotographSlug, portrait, withThomas } from "@/data/knowledge/chapters";
import { getPerson } from "@/lib/people";
import { listPublicGalleryRecords } from "@/lib/public-gallery";
import { isPrinted } from "@/lib/viewer-photographs";

export const revalidate = 3600;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const person = await getPerson(slug);
  if (!person) return { title: "Nobody by that name" };
  return {
    title: person.name,
    description: `The newspaper clippings in this archive that name ${person.name}.`,
    alternates: { canonical: `/people/${slug}` },
    // A name printed once says too little about a person to be found by it.
    robots: person.articles.length > 1 ? undefined : { index: false, follow: false },
  };
}

export default async function PersonPage({ params }: Props) {
  const { slug } = await params;
  const person = await getPerson(slug);
  if (!person) notFound();
  const isHe = slug === "saroop-singh";
  const isThomas = slug === "m-thomas";
  const when = (article: (typeof person.articles)[number]) => article.date || article.placed || "9999";
  const articles = [...person.articles].sort((a, b) => when(a).localeCompare(when(b)));
  const years = articles.map(article => (article.date || article.placed || "").slice(0, 4)).filter(Boolean);
  const count = articles.length === 1 ? "one clipping" : `${articles.length} clippings`;
  const span = years.length ? (years[0] === years.at(-1) ? ` from ${years[0]}` : `, from ${years[0]} to ${years.at(-1)}`) : "";
  const photographs = isHe ? (await listPublicGalleryRecords()).filter(isPrinted) : [];

  return (
    <main>
      <header className="opening">
        <div className={isHe ? "page grid gap-8 min-[900px]:grid-cols-[minmax(0,1fr)_auto] min-[900px]:items-center min-[900px]:gap-16" : "page"}>
          <div>
            <p className="mb-5"><Link href="/people" className="inline-flex min-h-11 items-center"><span className="link">Everyone named here</span></Link></p>
            <h1 className="grand">{isHe ? <>Saroop <em>Singh</em></> : person.name}</h1>
            <p className="premiere-lead">
              {isHe
                ? `He ran for Selangor in the 1930s. ${articles.length} clippings name him${span}. After the war we can’t always be sure it is the same man.`
                : `This name is printed in ${count}${span}. We don’t assume that it is always the same person.`}
            </p>
            {isHe && (
              <p className="film-buttons">
                <Link href="/#play" className="button button-marker">Play his story</Link>
                <Link href="/timeline" className="button film-quiet">Year by year</Link>
              </p>
            )}
          </div>
          {isHe && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={portrait.src} width={portrait.width} height={portrait.height} alt={portrait.reads} className="w-full max-w-sm rounded grayscale min-[900px]:w-[22rem]" />
          )}
        </div>
      </header>
      <div className="page space-y-16 pb-20 pt-10 sm:pt-14">
        {isHe && (
          <section aria-labelledby="did">
            <h2 id="did" className="headline text-4xl sm:text-6xl">What the papers say he did</h2>
            <ol className="mt-6 grid gap-x-12 min-[900px]:grid-cols-2">
              {life.map(event => (
                <li key={event.id} className="border-t border-rule">
                  <Link href={`/timeline#${event.id}`} className="group grid min-h-14 grid-cols-[3.75rem_minmax(0,1fr)] items-baseline py-3">
                    <span className="gothic text-2xl">{event.year}</span>
                    <span>
                      <span className="headline text-3xl"><span className="group-hover:bg-marker">{unbroken(event.headline)}</span></span>
                      {event.result && <span className="ml-3 whitespace-nowrap">{withFifths(event.result)}</span>}
                      {event.maybe && <span className="text-lead"> (maybe him)</span>}
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </section>
        )}
        {photographs.length > 0 && (
          <section aria-labelledby="pictures">
            <h2 id="pictures" className="headline text-4xl sm:text-6xl">The photographs that print his name</h2>
            <ul className="mt-6 grid grid-cols-2 gap-4 sm:max-w-3xl sm:gap-8">
              {photographs.map(record => {
                const size = record.display?.find(item => item.width >= 600) || record.display?.at(-1);
                return (
                  <li key={record.id}>
                    <Link href={`/gallery/${record.id}`} className="group block">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={size?.src || record.originalImageUrl} width={size?.width} height={size?.height} alt={record.title} loading="lazy" decoding="async" className="aspect-[4/5] w-full rounded object-cover object-top" />
                      <span className="headline mt-3 block text-2xl sm:text-3xl"><span className="group-hover:bg-marker">{record.title}</span></span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
        {isThomas && (
          <section aria-labelledby="against" className="grid gap-8 min-[900px]:grid-cols-2 min-[900px]:items-center min-[900px]:gap-14">
            <div>
              <h2 id="against" className="headline text-4xl sm:text-6xl">Against Saroop Singh</h2>
              <ul className="mt-5">
                {withThomas.map(meeting => (
                  <li key={meeting.source} className="border-t border-rule py-3">
                    <Link href={`/articles/${meeting.source}`}><span className="link">{meeting.race}</span></Link>, {meeting.when.replace(/^./, letter => letter.toLowerCase())}:
                    {" "}M. Thomas {["", "first", "second", "third"][meeting.thomas]}, Saroop Singh {["", "first", "second", "third"][meeting.his]}.
                  </li>
                ))}
              </ul>
            </div>
            <Link href={`/articles/${milePhotographSlug}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={milePhotograph.src} width={milePhotograph.width} height={milePhotograph.height} alt={milePhotograph.reads} loading="lazy" decoding="async" className="w-full rounded" />
            </Link>
          </section>
        )}
        <section aria-labelledby="clippings">
          <h2 id="clippings" className="headline mb-7 text-4xl sm:text-6xl">{isHe ? "Every clipping" : articles.length === 1 ? "The clipping" : "The clippings"}</h2>
          <ClippingRows articles={articles} />
        </section>
        <section className="border-t-[3px] border-ink pt-6">
          <h2 className="headline text-4xl">{isHe ? "Who were his family?" : `Do you know who ${person.name} was?`}</h2>
          <p className="mt-3 max-w-[36rem]">
            {isHe
              ? "No clipping names his parents, wife, brothers, sisters or children. We won’t guess from a surname or a face."
              : "One line is enough. It goes to the family first."}
          </p>
          <Link href="/remember" className="button button-marker mt-5">{isHe ? "Tell us what you know" : "Add what you know"}</Link>
        </section>
      </div>
    </main>
  );
}
