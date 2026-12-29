import type { Metadata } from "next";
import Link from "next/link";
import { SourceLinks, Cutting, unbroken, withFifths } from "@/components/clipping";
import { PlacesMap } from "@/components/places-map";
import { ShareLink } from "@/components/share-family";
import {
  life,
  milePhotograph,
  milePhotographCaption,
  milePhotographSlug,
  portrait,
  portraitCaption,
  portraitSlug,
  withThomas,
  type LifeEvent,
} from "@/data/knowledge/chapters";
import { getAllArticles } from "@/lib/articles";
import { typeset } from "@/lib/words";
import type { Article } from "@/types";

export const metadata: Metadata = { alternates: { canonical: "/" } };

function Stop({ event, articles }: { event: LifeEvent; articles: Map<string, Article> }) {
  const record = event.id === "half-mile-1937";
  const sources = event.sources.map(slug => articles.get(slug)).filter((article): article is Article => Boolean(article));
  return (
    <li id={event.id} className={`stop scroll-mt-24 ${record ? "stop-record on-ink" : event.kind === "named" ? "stop-named" : ""}`}>
      <div>
        <p className="gothic text-xl">{event.when}{event.place ? `, ${event.place}` : ""}</p>
        <h3 className={`headline mt-1 ${record ? "text-6xl sm:text-7xl" : "text-4xl sm:text-5xl"}`}>{unbroken(event.headline)}</h3>
        {event.result && (
          <p className={`headline mt-2 ${record ? "text-6xl text-marker sm:text-8xl" : "text-4xl"}`}>{withFifths(event.result)}</p>
        )}
        <p className="mt-4">{typeset(event.text)}</p>
        {event.doubt && <p className="doubt mt-4">{typeset(event.doubt)}</p>}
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
            record. His family keeps his story here, told from the newspapers that printed his name.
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
          Tap any piece to read the whole clipping. The yellow marks come from the newspaper library&rsquo;s website, which
          highlights the words you search for.
        </p>
        <nav aria-label="Years" className="mt-5">
          <ul className="gothic flex flex-wrap gap-x-6 text-3xl">
            {years.map(year => (
              <li key={year}><a href={`#year-${year}`} className="inline-flex min-h-11 items-center"><span className="link">{year}</span></a></li>
            ))}
          </ul>
        </nav>
        <div className="life mt-8">
          <div className="lane" aria-hidden="true"><span className="runner" /></div>
          <ol className="life-years">
            {years.map(year => (
              <li key={year} id={`year-${year}`}>
                <h3 className="year-label">{year}</h3>
                <ol>
                  {year === 1938 && (
                    <li className="pb-4 pt-5">
                      <p className="doubt max-w-[34rem]">From here to February 1940 our clippings say who was due to run, not who won. We have no result for any of these races.</p>
                    </li>
                  )}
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

      <section className="page border-t-[3px] border-ink py-12 sm:py-20" aria-labelledby="thomas-heading">
        <h2 id="thomas-heading" className="headline text-5xl sm:text-7xl">Him and M. Thomas</h2>
        <div className="mt-6 grid gap-9 min-[900px]:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] min-[900px]:items-start min-[900px]:gap-16">
          <Link href={`/articles/${milePhotographSlug}`} className="block max-w-[32rem] min-[900px]:max-w-none">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="halftone" src={milePhotograph.src} width={milePhotograph.width} height={milePhotograph.height} alt={milePhotograph.reads} loading="lazy" decoding="async" />
            <span className="block bg-sheet p-3"><Cutting crop={milePhotographCaption} /></span>
            <span className="mt-2 block text-base text-lead">Saroop Singh is on the right, number 48.</span>
          </Link>
          <div>
            <p className="max-w-[34rem]">
              Thomas won the first race we have, and Saroop Singh came third. A year later, in the record half-mile, it was the
              other way round.
            </p>
            <table className="places-table mt-7">
              <thead>
                <tr><td /><th scope="col">Saroop Singh</th><th scope="col">M. Thomas</th></tr>
              </thead>
              <tbody>
                {withThomas.map(meeting => (
                  <tr key={meeting.source}>
                    <th scope="row">
                      <Link href={`/articles/${meeting.source}`}><span className="link">{meeting.race}</span></Link>
                      <span className="block text-lg text-lead">{meeting.when}</span>
                    </th>
                    {[meeting.his, meeting.thomas].map((place, index) => (
                      <td key={index}><span className={place === 1 ? "marked" : ""}>{["", "1st", "2nd", "3rd"][place]}</span></td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-7 max-w-[34rem]">
              After that they were on the same side. The papers name them both for the Selangor Harriers{" "}
              <a className="link" href="#cross-country-1939">in 1939</a> and <a className="link" href="#ipoh-1940">in 1940</a>.
            </p>
            <p className="doubt mt-5 max-w-[34rem]">The papers print only the name. We take every M. Thomas to be the same man.</p>
          </div>
        </div>
      </section>

      <section className="page border-t-[3px] border-ink py-12 sm:py-20" aria-labelledby="map-heading">
        <h2 id="map-heading" className="headline text-5xl sm:text-7xl">Where the papers place him</h2>
        <p className="mb-8 mt-4 max-w-[38rem]">
          Whenever a result names a place, it is Kuala Lumpur. The papers also name him for Seremban, Ipoh and Singapore, but
          we have no result from those three. Tap a place to see what they say.
        </p>
        <PlacesMap />
      </section>

      <section className="on-ink bg-ink text-sheet" aria-labelledby="unknown-heading">
        <div className="page grid gap-12 py-12 sm:py-20 min-[900px]:grid-cols-2 min-[900px]:gap-16">
          <div>
            <h2 id="unknown-heading" className="headline text-5xl sm:text-7xl">What we still don&rsquo;t know</h2>
            <ul className="mt-6 space-y-5">
              <li>Whether he ran for the Malayan title in 1937.</li>
              <li>When the photograph of him with M. Thomas was taken.</li>
              <li>Where he was born, and when he died. No clipping says.</li>
              <li>What his work on the railway was.</li>
              <li><Link className="link" href="/gallery">Who is in the family&rsquo;s photographs</Link>. Nobody has named them yet.</li>
            </ul>
          </div>
          <div>
            <h2 className="headline text-5xl sm:text-7xl">Did you know him, or hear about him?</h2>
            <p className="mt-6 max-w-[34rem]">One line is enough. It goes to the family first, and nothing appears here until they have read it.</p>
            <Link href="/remember" className="button button-marker mt-6">Add a memory</Link>
            <p className="mt-9 max-w-[34rem]">Never met him? Send this to someone who did.</p>
            <p className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
              <ShareLink path="/" label="Send his story" className="button bg-sheet text-ink hover:bg-marker" text="Saroop Singh set the Selangor half-mile record in Kuala Lumpur in 1937. His family is collecting what people remember of him." />
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
