import type { Metadata } from "next";
import Link from "next/link";
import { SourceLinks, Cutting, unbroken, withFifths } from "@/components/clipping";
import { PlacesMap } from "@/components/places-map";
import {
  life,
  milePhotograph,
  milePhotographCaption,
  milePhotographSlug,
  portrait,
  portraitCaption,
  portraitSlug,
  type LifeEvent,
} from "@/data/knowledge/chapters";
import { getAllArticles } from "@/lib/articles";
import type { Article } from "@/types";

export const metadata: Metadata = { alternates: { canonical: "/" } };

function Stop({ event, articles }: { event: LifeEvent; articles: Map<string, Article> }) {
  const record = event.id === "half-mile-1937";
  const sources = event.sources.map(slug => articles.get(slug)).filter((article): article is Article => Boolean(article));
  return (
    <li id={event.id} className={`stop scroll-mt-24 ${record ? "stop-record on-ink" : ""}`}>
      <div>
        <p className="gothic text-xl">{event.when}{event.place ? `, ${event.place}` : ""}</p>
        <h3 className={`headline mt-1 ${record ? "text-6xl sm:text-7xl" : "text-4xl sm:text-5xl"}`}>{unbroken(event.headline)}</h3>
        {event.result && (
          <p className={`headline mt-2 ${record ? "text-6xl text-marker sm:text-8xl" : "text-4xl"}`}>{withFifths(event.result)}</p>
        )}
        <p className="mt-4">{event.text}</p>
        {event.doubt && <p className="doubt mt-4">{event.doubt}</p>}
        {record && (
          <Link href="/half-mile#run" className="button button-marker mt-6">Run the race</Link>
        )}
      </div>
      <div className="mt-5 min-[900px]:mt-1">
        <Link href={`/articles/${event.sources[0]}`} className="cutting"><Cutting crop={event.crop} /></Link>
        <div className="mt-2"><SourceLinks articles={sources} /></div>
      </div>
    </li>
  );
}

export default async function HomePage() {
  const articles = new Map((await getAllArticles()).map(article => [article.slug, article]));
  const years = [...new Set(life.map(event => event.year))];

  return (
    <main data-front>
      <section className="page grid gap-x-14 gap-y-7 pb-14 pt-5 min-[900px]:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] min-[900px]:items-end min-[900px]:pb-20 min-[900px]:pt-10">
        <div>
          <h1 className="headline text-[clamp(7.5rem,38vw,11rem)] uppercase leading-[0.8] min-[900px]:text-[clamp(11rem,20vw,19rem)]">
            Saroop <span className="marked marked-now">Singh</span>
          </h1>
          <p className="mt-6 max-w-[34rem] text-xl leading-normal sm:text-2xl sm:leading-normal">
            He ran the half-mile in {withFifths("2 min 6 4/5 sec")} in Kuala Lumpur on 17 July 1937. It was a new Selangor
            record. This is his story, from the newspapers that printed his name.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-3">
            <Link href="/half-mile#run" className="button button-marker">Run the race</Link>
            <a href="#life" className="gothic inline-flex min-h-11 items-center text-2xl"><span className="link">Read his story</span></a>
          </div>
        </div>
        <Link href={`/articles/${portraitSlug}`} className="block max-w-[32rem] min-[900px]:max-w-none">
          {/* The first picture on the page: fetched at once. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="halftone" src={portrait.src} width={portrait.width} height={portrait.height} alt={portrait.reads} fetchPriority="high" />
          <span className="block bg-sheet p-3"><Cutting crop={portraitCaption} eager /></span>
          <span className="gothic mt-2 block text-lg text-lead">The Straits Times, 19 July 1937, page 15</span>
        </Link>
      </section>

      <section id="life" className="page scroll-mt-4 border-t-[3px] border-ink pt-8" aria-labelledby="life-heading">
        <h2 id="life-heading" className="headline max-w-4xl text-5xl sm:text-7xl">Every time the papers named him</h2>
        <p className="mt-4 max-w-[38rem]">
          The yellow marks are the newspaper library&rsquo;s. They show where a search for his name landed. Tap any cutting to
          read the whole clipping.
        </p>
        <div className="life mt-8">
          <div className="lane" aria-hidden="true"><span className="runner" /></div>
          <ol className="life-years">
            {years.map(year => (
              <li key={year}>
                <h3 className="year-label">{year}</h3>
                <ol>
                  {life.filter(event => event.year === year).map(event => <Stop key={event.id} event={event} articles={articles} />)}
                  {year === 1940 && (
                    <li className="pb-24 pt-10 min-[900px]:pb-40">
                      <p className="headline text-4xl text-lead sm:text-5xl">1941 to 1948</p>
                      <p className="mt-2 max-w-[34rem]">Nothing. The archive holds no clipping from these eight years. If you know where he was, <Link className="link" href="/remember">please tell us</Link>.</p>
                    </li>
                  )}
                </ol>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="page border-t-[3px] border-ink py-12 sm:py-20" aria-labelledby="map-heading">
        <h2 id="map-heading" className="headline text-5xl sm:text-7xl">Where the papers place him</h2>
        <p className="mb-8 mt-4 max-w-[38rem]">
          Every result with a place on it is from Kuala Lumpur. The papers also name him for Seremban, Ipoh and Singapore,
          but the archive has no result from those three.
        </p>
        <PlacesMap />
      </section>

      <section className="on-ink bg-ink text-sheet" aria-labelledby="unknown-heading">
        <div className="page grid gap-10 py-12 sm:py-20 min-[900px]:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] min-[900px]:gap-16">
          <div>
            <h2 id="unknown-heading" className="headline text-5xl sm:text-7xl">What we still don&rsquo;t know</h2>
            <ul className="mt-6 space-y-5">
              <li>When this photograph was taken. He won this mile, M. Thomas was second, and the cutting has no date.</li>
              <li>Whether he ran for the Malayan title in 1937.</li>
              <li>Where he was born, and when he died. No clipping says.</li>
              <li>What his work on the railway was.</li>
              <li><Link className="link" href="/gallery">Who is in the family&rsquo;s photographs</Link>. Nobody has named them yet.</li>
            </ul>
            <p className="headline mt-10 text-4xl sm:text-5xl">Did you know him, or hear about him?</p>
            <p className="mt-3 max-w-[34rem]">One line is enough. It goes to the family first, and nothing appears here until they have read it.</p>
            <Link href="/remember" className="button button-marker mt-6">Add a memory</Link>
          </div>
          <Link href={`/articles/${milePhotographSlug}`} className="block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="halftone" src={milePhotograph.src} width={milePhotograph.width} height={milePhotograph.height} alt={milePhotograph.reads} loading="lazy" decoding="async" />
            <span className="block bg-sheet p-3"><Cutting crop={milePhotographCaption} /></span>
          </Link>
        </div>
      </section>
    </main>
  );
}
