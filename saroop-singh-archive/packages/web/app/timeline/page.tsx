import type { Metadata } from "next";
import Link from "next/link";
import { SourceLinks, Cutting, unbroken, withFifths } from "@/components/clipping";
import { life, milePhotograph, milePhotographCaption, milePhotographSlug, withThomas, type LifeEvent, portrait } from "@/data/knowledge/chapters";
import { getAllArticles } from "@/lib/articles";
import { typeset } from "@/lib/words";
import type { Article } from "@/types";

export const metadata: Metadata = {
  title: "Timeline",
  description: "Saroop Singh's life year by year, each step with the newspaper clipping it comes from.",
  alternates: { canonical: "/timeline" },
};

/** A place on a team list: one short paragraph that ends with its clippings. */
function BriefStop({ event, articles }: { event: LifeEvent; articles: Map<string, Article> }) {
  const sources = event.sources.map(slug => articles.get(slug)).filter((article): article is Article => Boolean(article));
  return (
    <li id={event.id} className="stop-brief scroll-mt-24">
      <div>
        <p className="gothic text-xl">{event.when}{event.place ? `, ${event.place}` : ""}</p>
        <p className="mt-1 max-w-[38rem]">{typeset(event.text)}</p>
        <SourceLinks articles={sources} />
      </div>
      {/* On a phone six cuttings in a row would be a long way to scroll. */}
      <Link href={`/articles/${event.sources[0]}`} className="cutting hidden min-[900px]:block"><Cutting crop={event.crop} /></Link>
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
          <p className={`headline mt-2 ${record ? "text-[clamp(2.6rem,13vw,3.75rem)] text-marker min-[900px]:text-[clamp(3rem,4.8vw,5rem)]" : "text-4xl"}`}>{withFifths(event.result)}</p>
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

export default async function TimelinePage() {
  const articles = new Map((await getAllArticles()).map(article => [article.slug, article]));
  const certain = life.filter(event => !event.maybe);
  const years = [...new Set(certain.map(event => event.year))];

  return (
    <main>
      <header className="opening">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="opening-picture" src={portrait.src} width={portrait.width} height={portrait.height} alt="" decoding="async" />
        <div className="page">
          <h1 className="grand">A life, assembled from surviving traces.</h1>
          <p className="premiere-lead">
            What the papers said about him, year by year. Tap any piece to read the whole clipping. The yellow marks come
            from the newspaper library&rsquo;s website, which highlights the words you search for.
          </p>
        </div>
      </header>
      <section id="life" className="page scroll-mt-4 pt-6" aria-label="Year by year">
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
                      <p className="mt-2 max-w-[34rem]">Nothing. Japan invaded Malaya in December 1941 and held it until September 1945, and the archive has no clipping of him from these eight years. If you know where he was, <Link className="link" href="/remember">please tell us</Link>.</p>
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

      <section className="on-ink bg-ink text-sheet" aria-labelledby="unknown-heading">
        <div className="page grid gap-10 py-12 sm:py-20 min-[900px]:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] min-[900px]:gap-16">
          <div>
            <h2 id="unknown-heading" className="headline text-5xl sm:text-7xl">What we still don&rsquo;t know</h2>
            <ul className="mt-6 space-y-5">
              <li>Whether he ran for the Malayan title in 1937.</li>
              <li>When the photograph of him with M. Thomas was taken.</li>
              <li>Where he was born, and when he died. No clipping says.</li>
              <li>What his work on the railway was.</li>
              <li>Who the people in <Link className="link" href="/gallery">the family&rsquo;s photographs</Link> are.</li>
            </ul>
          </div>
          <div className="min-[900px]:self-end">
            <p>Did you know him, or hear about him? One line is enough, and it goes to the family first.</p>
            <Link href="/remember" className="button button-marker mt-6">Add a memory</Link>
          </div>
        </div>
      </section>
    </main>
  );
}
