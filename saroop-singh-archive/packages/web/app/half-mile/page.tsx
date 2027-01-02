import type { Metadata } from "next";
import Link from "next/link";
import { Cutting, SourceLinks, citation, withFifths } from "@/components/clipping";
import { cropBySlug, portrait, portraitCaption, portraitSlug, recordHeadline, recordSlug } from "@/data/knowledge/chapters";
import { getAllArticles } from "@/lib/articles";
import type { Article } from "@/types";
import { Race } from "./race";

export const metadata: Metadata = {
  title: "The half-mile record, 17 July 1937",
  description: "Watch Saroop Singh's record half-mile against the old one, and read how four newspapers told it.",
  alternates: { canonical: "/half-mile" },
};

const resultSlug = "1937-07-18_straits-times_selangor-athletic-meeting-saroop-singh-record";
const tribuneSlug = "1937-07-24_morning-tribune_half-mile-record-broken-at-selangor-aaa-meet";
const achillesSlug = "unknown-date_unknown-newspaper_malaya-tokyo-olympics-saroop-singh-mention";

export default async function HalfMilePage() {
  const articles = new Map((await getAllArticles()).map(article => [article.slug, article]));
  const source = (slug: string) => [articles.get(slug)].filter((article): article is Article => Boolean(article));
  const cite = (slug: string) => { const article = articles.get(slug); return article ? citation(article) : ""; };

  return (
    <main>
      <section className="on-ink bg-ink text-sheet">
        <div className="page grid gap-x-14 gap-y-7 pb-12 pt-6 min-[900px]:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] min-[900px]:grid-rows-[auto_auto_1fr] min-[900px]:pb-16 min-[900px]:pt-12">
          <div>
            <h1 className="headline text-5xl sm:text-8xl">Saroop Singh against the old record</h1>
            <p className="gothic mt-2 text-xl sm:text-3xl">The half-mile, about 800 metres. 17 July 1937</p>
          </div>
          {/* On a phone the race comes straight after the title, so its button is on the first screen. */}
          <Race />
          <p className="max-w-[34rem] min-[900px]:col-start-1 min-[900px]:row-start-2">
            Selangor championships, Kuala Lumpur. The record belonged to Fauja Singh, at {withFifths("2 min 7 4/5 sec")}.
            Saroop Singh had already won the mile the day before.
          </p>
          <p className="doubt max-w-[34rem] self-start min-[900px]:col-start-1 min-[900px]:row-start-3">
            The papers give only the finishing times. We drew a 440-yard track and spread each time evenly over two laps. Both
            are our guess at how it looked.
          </p>
        </div>
      </section>

      <section className="page py-12 sm:py-20" aria-labelledby="papers">
        <h2 id="papers" className="headline text-5xl sm:text-7xl">How the papers told it</h2>
        <ol className="mt-8 space-y-14 sm:space-y-20">
          <li className="grid gap-5 min-[900px]:grid-cols-2 min-[900px]:gap-14">
            <div>
              <h3 className="headline text-4xl">On Sunday, two lines</h3>
              <p className="mt-3">
                The first report is one entry in a column of results: his name, his time and the words &ldquo;a new Selangor
                record.&rdquo;
              </p>
              <div className="mt-3"><SourceLinks articles={source(resultSlug)} /></div>
            </div>
            <Link className="cutting self-start" href={`/articles/${resultSlug}`}><Cutting crop={cropBySlug[resultSlug]} /></Link>
          </li>
          <li className="grid gap-5 min-[900px]:grid-cols-2 min-[900px]:gap-14">
            <div>
              <h3 className="headline text-4xl">On Monday, the headline</h3>
              <p className="mt-3">
                By Monday he was the headline. The correspondent in Kuala Lumpur wrote that he had &ldquo;a beautifully easy
                action and an effortless stride with plenty in reserve at the finish.&rdquo; Mewa Singh was second and M.
                Thomas third. Their times were not printed.
              </p>
              <p className="mt-3">
                Beside it is a cable from New York: at Dallas, John Woodruff had just run 800 metres in 1 min 47.8 sec, a
                world record. 800 metres is about five yards short of a half-mile.
              </p>
              <div className="mt-3"><SourceLinks articles={source(recordSlug)} /></div>
            </div>
            <Link className="cutting self-start" href={`/articles/${recordSlug}`}><Cutting crop={recordHeadline} /></Link>
          </li>
          <li className="grid gap-5 min-[900px]:grid-cols-2 min-[900px]:gap-14">
            <div>
              <h3 className="headline text-4xl">The same Monday, his face</h3>
              <p className="mt-3">
                The Straits Times also printed his photograph. He is wearing the vest of the V.I.O.B.A., the Victoria
                Institution Old Boys&rsquo; Association.
              </p>
              <div className="mt-3"><SourceLinks articles={source(portraitSlug)} /></div>
            </div>
            <Link className="block max-w-md self-start" href={`/articles/${portraitSlug}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="halftone" src={portrait.src} width={portrait.width} height={portrait.height} alt={portrait.reads} loading="lazy" decoding="async" />
              <span className="block bg-sheet p-3"><Cutting crop={portraitCaption} /></span>
            </Link>
          </li>
          <li className="grid gap-5 min-[900px]:grid-cols-2 min-[900px]:gap-14">
            <div>
              <h3 className="headline text-4xl">A week later, a different time</h3>
              <p className="mt-3">
                The Morning Tribune gave the old record as {withFifths("2 min 6 4/5 sec")}, and said he knocked a second off
                it. If so, he ran {withFifths("2 min 5 4/5 sec")}, a second faster than the Straits Times said.
              </p>
              <p className="mt-3">
                We use {withFifths("2 min 6 4/5 sec")}. The Straits Times printed it on the Sunday and again on the Monday, and so did{" "}
                <Link className="link" href={`/articles/${achillesSlug}`}>the columnist Achilles</Link>.
              </p>
              <div className="mt-3"><SourceLinks articles={source(tribuneSlug)} /></div>
            </div>
            <Link className="cutting self-start" href={`/articles/${tribuneSlug}`} aria-label={`Read the clipping: ${cite(tribuneSlug)}`}><Cutting crop={cropBySlug[tribuneSlug]} /></Link>
          </li>
        </ol>
        <p className="mt-14 flex flex-wrap items-center gap-x-7 gap-y-3 sm:mt-20">
          <Link className="button" href="/timeline#railway-1937">What he did next</Link>
          <Link className="gothic inline-flex min-h-11 items-center text-2xl" href="/remember"><span className="link">Add a memory</span></Link>
        </p>
      </section>
    </main>
  );
}
