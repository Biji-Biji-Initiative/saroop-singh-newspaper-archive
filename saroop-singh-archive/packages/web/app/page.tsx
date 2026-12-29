import type { Metadata } from "next";
import Link from "next/link";
import { Fragment } from "react";
import { SourceLinks, Cutting, citation, unbroken, withFifths } from "@/components/clipping";
import { Memories } from "@/components/memories";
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
import { listPublicMemories } from "@/lib/public-memories";
import { typeset } from "@/lib/words";
import type { Article } from "@/types";

export const revalidate = 3600;

export const metadata: Metadata = { alternates: { canonical: "/" } };

/** How many memories the front page shows before it sends people to the rest. */
const MEMORIES_HERE = 4;

/** A place on a team list: one short paragraph that ends with its clippings. */
function BriefStop({ event, articles }: { event: LifeEvent; articles: Map<string, Article> }) {
  const sources = event.sources.map(slug => articles.get(slug)).filter((article): article is Article => Boolean(article));
  return (
    <li id={event.id} className="stop-brief scroll-mt-24">
      <p className="gothic text-xl">{event.when}{event.place ? `, ${event.place}` : ""}</p>
      <p className="mt-1 max-w-[38rem]">{typeset(event.text)}</p>
      <p className="gothic mt-1 max-w-[38rem] text-lg leading-loose">
        {sources.map((article, index) => (
          <Fragment key={article.slug}>{index > 0 && ", "}<Link className="link" href={`/articles/${article.slug}`}>{citation(article)}</Link></Fragment>
        ))}
      </p>
    </li>
  );
}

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
  const certain = life.filter(event => !event.maybe);
  const years = [...new Set(certain.map(event => event.year))];
  const memories = await listPublicMemories();

  return (
    <main data-front>
      <section className="page grid grid-cols-[minmax(0,1.62fr)_minmax(0,1fr)] gap-x-4 gap-y-6 pb-14 pt-6 min-[900px]:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] min-[900px]:grid-rows-[1fr_auto] min-[900px]:gap-x-14 min-[900px]:pb-20 min-[900px]:pt-10">
        <h1 className="headline text-[clamp(4.5rem,24vw,11rem)] uppercase leading-[0.8] min-[900px]:self-end min-[900px]:text-[clamp(11rem,20vw,19rem)]">
          Saroop <span className="marked marked-now">Singh</span>
        </h1>
        {/* His face stands beside his name on a phone too, so it is on the first screen. */}
        <Link href={`/articles/${portraitSlug}`} className="block min-[900px]:row-span-2 min-[900px]:self-end">
          {/* The first picture on the page: fetched at once. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="halftone" src={portrait.src} width={portrait.width} height={portrait.height} alt={portrait.reads} fetchPriority="high" />
          <span className="hidden bg-sheet p-3 min-[900px]:block"><Cutting crop={portraitCaption} /></span>
          <span className="gothic mt-2 block text-base leading-tight text-lead min-[900px]:text-lg">The Straits Times, 19 July 1937<span className="hidden min-[900px]:inline">, page 15</span></span>
        </Link>
        <div className="col-span-2 min-[900px]:col-span-1">
          <p className="max-w-[34rem] text-xl leading-normal sm:text-2xl sm:leading-normal">
            He ran for Selangor, the state around Kuala Lumpur, in the 1930s. In 1937 he broke its record for the half-mile,
            about 800 metres, by one second. His time was {withFifths("2 min 6 4/5 sec")}. His family keeps his story here,
            told from the newspapers that printed his name.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-3">
            <Link href="/half-mile#run" className="button button-marker">Run the race</Link>
            <a href="#life" className="gothic inline-flex min-h-11 items-center text-2xl"><span className="link">Read his story</span></a>
          </div>
        </div>
      </section>

      <section id="life" className="page scroll-mt-4 border-t-[3px] border-ink pt-8" aria-labelledby="life-heading">
        <h2 id="life-heading" className="headline max-w-4xl text-5xl sm:text-7xl">What the papers said, year by year</h2>
        <p className="mt-4 max-w-[38rem]">
          Tap any piece to read the whole clipping. The yellow marks come from the newspaper library&rsquo;s website, which
          highlights the words you search for.
        </p>
        <nav aria-label="Years" className="mt-5">
          <ul className="gothic flex flex-wrap gap-x-6 text-3xl">
            {years.map(year => (
              <li key={year}><a href={`#year-${year}`} className="inline-flex min-h-11 items-center"><span className="link">{year}</span></a></li>
            ))}
            <li><a href="#maybe-him" className="inline-flex min-h-11 items-center"><span className="link">Maybe him</span></a></li>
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
                      <p className="max-w-[34rem]">For the next twenty months he was picked again and again. These clippings are team lists, printed before each race, so we don&rsquo;t know how he finished.</p>
                    </li>
                  )}
                  {certain.filter(event => event.year === year).map(event =>
                    event.brief ? <BriefStop key={event.id} event={event} articles={articles} /> : <Stop key={event.id} event={event} articles={articles} />,
                  )}
                  {year === 1940 && (
                    <li className="pb-24 pt-10 min-[900px]:pb-40">
                      <p className="headline text-4xl text-lead sm:text-5xl">1941 to 1948</p>
                      <p className="mt-2 max-w-[34rem]">Nothing. The archive holds no clipping from these eight years. If you know where he was, <Link className="link" href="/remember">please tell us</Link>.</p>
                    </li>
                  )}
                </ol>
              </li>
            ))}
            <li id="maybe-him">
              <h3 className="year-label">Maybe him</h3>
              <ol>{life.filter(event => event.maybe).map(event => <Stop key={event.id} event={event} articles={articles} />)}</ol>
            </li>
          </ol>
        </div>
        <p className="pb-12 pt-8 sm:pb-20"><Link className="button" href="/articles">See all {articles.size} clippings</Link></p>
      </section>

      <section className="page border-t-[3px] border-ink py-12 sm:py-20" aria-labelledby="thomas-heading">
        <h2 id="thomas-heading" className="headline text-5xl sm:text-7xl">Saroop Singh and M. Thomas</h2>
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
              They were on the same side too. The papers name them both for the Selangor Harriers{" "}
              <a className="link" href="#cross-country-1939">in 1939</a> and <a className="link" href="#ipoh-1940">in 1940</a>.
            </p>
            <p className="doubt mt-5 max-w-[34rem]">The papers print only the name. We take every M. Thomas to be the same man.</p>
          </div>
        </div>
      </section>

      <section className="page border-t-[3px] border-ink py-12 sm:py-20" aria-labelledby="map-heading">
        <h2 id="map-heading" className="headline text-5xl sm:text-7xl">The places in his story</h2>
        <p className="mb-8 mt-4 max-w-[38rem]">
          When a result says where he ran, it was in Kuala Lumpur. He was also picked for races at Seremban and Ipoh. The
          Singapore tour of 1949 may have been another man. Tap a place to see what happened there.
        </p>
        <PlacesMap />
      </section>

      {memories.length > 0 && (
        <section className="page border-t-[3px] border-ink py-12 sm:py-20" aria-labelledby="remembered-heading">
          <h2 id="remembered-heading" className="headline text-5xl sm:text-7xl">What people remember</h2>
          <p className="mt-4 max-w-[38rem]">These are memories, sent to the family in each person&rsquo;s own words.</p>
          <Memories memories={memories.slice(0, MEMORIES_HERE)} short />
          <p className="mt-9"><Link className="button" href="/remember#remembered">{memories.length > MEMORIES_HERE ? `Read all ${memories.length} memories` : "Read them in full"}</Link></p>
        </section>
      )}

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
