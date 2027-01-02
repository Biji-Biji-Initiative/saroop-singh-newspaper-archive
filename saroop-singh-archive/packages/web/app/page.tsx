import type { Metadata } from "next";
import Link from "next/link";
import { ArchiveQr } from "@/components/archive-qr";
import { Cutting, SourceLinks, withFifths } from "@/components/clipping";
import { Film, type Chapter } from "@/components/film";
import { Memories } from "@/components/memories";
import { PlacesMap } from "@/components/places-map";
import { ShareLink } from "@/components/share-family";
import scans from "@/content/scans.json";
import {
  life,
  milePhotograph,
  milePhotographCaption,
  milePhotographSlug,
  portrait,
  portraitSlug,
  recordSlug,
  withThomas,
  type LifeEvent,
} from "@/data/knowledge/chapters";
import { getAllArticles } from "@/lib/articles";
import { listPublicGalleryRecords } from "@/lib/public-gallery";
import { listPublicMemories } from "@/lib/public-memories";
import { SITE_ORIGIN } from "@/lib/site";
import { isPrinted } from "@/lib/viewer-photographs";
import { typeset } from "@/lib/words";
import type { Article } from "@/types";
import { Race } from "./half-mile/race";

export const revalidate = 3600;

export const metadata: Metadata = { alternates: { canonical: "/" } };

/** How many memories the film shows before it sends people to the rest. */
const MEMORIES_HERE = 4;

type Scan = { width: number; height: number; name?: number[]; names?: number[][] };

const chapters: Chapter[] = [
  { id: "opening", label: "Saroop Singh" },
  { id: "mile-1936", label: "1936, the first clipping" },
  { id: "mile-1937", label: "1937, the mile" },
  { id: "half-mile-1937", label: "1937, the race" },
  { id: "record", label: "1937, the record" },
  { id: "face", label: "1937, his picture in the paper" },
  { id: "thomas", label: "M. Thomas" },
  { id: "railway-1937", label: "1937, the railway sports" },
  { id: "picked", label: "1938 to 1940" },
  { id: "railway-1940", label: "1940, champion" },
  { id: "silence", label: "1941 to 1948" },
  { id: "cup-1949", label: "1949, a cup" },
  { id: "maybe-him", label: "1953, maybe him" },
  { id: "places", label: "The places" },
  { id: "photographs", label: "The photographs" },
  { id: "remembered", label: "What people remember" },
  { id: "unfinished", label: "Your turn" },
];

const event = (id: string) => life.find(item => item.id === id) as LifeEvent;

/** The newspaper within two scans that also show the library's own buttons, and his face in one of them. */
const printed: Record<string, { paper: number[]; name?: number[] }> = {
  [portraitSlug]: { paper: [70, 184, 425, 690], name: [205, 215, 315, 395] },
  "1953-06-04_singapore-standard_selangor-hockey": { paper: [70, 198, 512, 410] },
};

/** A newspaper page that the film flies over, from the whole of it to his name. */
function Page({ article, nth = 0 }: { article?: Article; nth?: number }) {
  if (!article?.image) return null;
  const part = printed[article.slug];
  const scan = (scans as Record<string, Scan>)[article.image.split("/").pop() || ""];
  const name = part?.name || scan?.names?.[nth] || scan?.name;
  if (!scan || !name) return null;
  const paper = part?.paper || [0, 0, scan.width, scan.height];
  return (
    // The whole scan, at its own size: the camera does the rest.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className="film-page"
      src={article.image}
      width={scan.width}
      height={scan.height}
      alt=""
      loading="lazy"
      decoding="async"
      data-name={name.join(",")}
      data-paper={paper.join(",")}
      style={part && { clipPath: `inset(${paper[1]}px ${scan.width - paper[2]}px ${scan.height - paper[3]}px ${paper[0]}px)` }}
    />
  );
}

/** One clipping fills the screen, then what it says. */
function ClippingScene({ step, id = step.id, title, articles, nth, children }: {
  step: LifeEvent;
  id?: string;
  title: string;
  articles: Map<string, Article>;
  nth?: number;
  children?: React.ReactNode;
}) {
  // Time for the flight, and then for reading the words aloud.
  const seconds = 5 + Math.round(`${step.text} ${step.doubt || ""}`.split(/\s+/).length / 3);
  const sources = step.sources.map(slug => articles.get(slug)).filter((article): article is Article => Boolean(article));
  return (
    <section id={id} className="scene scene-long" data-scene data-seconds={seconds} aria-labelledby={`${id}-title`}>
      <div className="stage">
        <Page article={sources[0]} nth={nth} />
        <div className="film-words">
          <p className="film-when">{step.when}{step.place ? `, ${step.place}` : ""}</p>
          <h2 id={`${id}-title`} className="grand">{title}</h2>
          {step.result && <p className="film-result">{withFifths(step.result)}</p>}
          <p>{typeset(step.text)}</p>
          {step.doubt && <p className="doubt">{typeset(step.doubt)}</p>}
          {children}
          <div className="film-sources"><SourceLinks articles={sources} /></div>
        </div>
      </div>
    </section>
  );
}

export default async function HomePage() {
  const [list, memories, records] = await Promise.all([getAllArticles(), listPublicMemories(), listPublicGalleryRecords()]);
  const articles = new Map(list.map(article => [article.slug, article]));
  const picked = life.filter(item => item.brief);
  // Only the original photographs: the story itself never shows a version made by a program.
  const faces = records.filter(record => !isPrinted(record) && !/group/i.test(record.title)).slice(0, 3);
  const shown = chapters.filter(({ id }) => (id !== "photographs" || faces.length > 0) && (id !== "remembered" || memories.length > 0));

  return (
    <Film chapters={shown}>
      <section id="opening" className="scene scene-long film-opening" data-scene data-seconds="5">
        <div className="stage">
          {/* The first picture on the page: fetched at once. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="film-face" src={portrait.src} width={portrait.width} height={portrait.height} alt={portrait.reads} fetchPriority="high" />
          <div className="film-title">
            <h1 className="grand">Saroop <em>Singh</em></h1>
            <p className="film-tag">A runner in the record. A family memory.</p>
            <p className="film-first">
              He ran for Selangor, the state around Kuala Lumpur. In July 1937 he broke its record for the half-mile, about
              800 metres, in {withFifths("2 min 6 4/5 sec")}.
            </p>
            <p className="film-buttons">
              <a href="#mile-1936" data-play className="button button-marker">Play his story</a>
              <Link href="/gallery" className="button film-quiet">Photographs</Link>
            </p>
          </div>
        </div>
      </section>

      <ClippingScene step={event("mile-1936")} title="A name enters the record." articles={articles} />
      <ClippingScene step={event("mile-1937")} title="First in the mile." articles={articles} />

      <section id="half-mile-1937" className="scene film-race" data-scene data-seconds="18" aria-labelledby="race-title">
        <div className="page">
          <div>
            <p className="film-when">{event("half-mile-1937").when}, Kuala Lumpur</p>
            <h2 id="race-title" className="grand">Two laps against the old record.</h2>
            <p className="film-note">
              Fauja Singh held it, at {withFifths("2 min 7 4/5 sec")}. The papers give only the finishing times, so we spread
              each one evenly over a 440-yard track. <Link className="link" href="/half-mile">How four papers told it</Link>
            </p>
          </div>
          <Race />
        </div>
      </section>

      <ClippingScene step={{ ...event("half-mile-1937"), text: "Saroop Singh beat it by one second, and the Straits Times said it was the only record broken at the meeting. It liked how he ran too: “a beautifully easy action and an effortless stride with plenty in reserve at the finish.”", sources: [recordSlug] }} id="record" title="The record." articles={articles} />

      <section id="face" className="scene scene-long" data-scene data-seconds="8" aria-labelledby="face-title">
        <div className="stage">
          <Page article={articles.get(portraitSlug)} />
          <div className="film-words">
            <p className="film-when">Monday 19 July 1937</p>
            <h2 id="face-title" className="grand">His face in the paper.</h2>
            <p>
              The Straits Times printed his photograph. He wears the vest of the V.I.O.B.A., the Victoria Institution Old
              Boys&rsquo; Association.
            </p>
            <SourceLinks articles={[articles.get(portraitSlug)].filter((article): article is Article => Boolean(article))} />
          </div>
        </div>
      </section>

      <section id="thomas" className="scene scene-long" data-scene data-seconds="10" aria-labelledby="thomas-title">
        <div className="stage">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="film-photograph" src={milePhotograph.src} width={milePhotograph.width} height={milePhotograph.height} alt={milePhotograph.reads} loading="lazy" decoding="async" />
          <div className="film-words">
            <p className="film-when">Number 48 and number 57</p>
            <h2 id="thomas-title" className="grand">Thomas won. Then it was his turn.</h2>
            <table className="film-table">
              <thead><tr><td /><th scope="col">Saroop Singh</th><th scope="col">M. Thomas</th></tr></thead>
              <tbody>
                {withThomas.map(meeting => (
                  <tr key={meeting.source}>
                    <th scope="row"><Link href={`/articles/${meeting.source}`}><span className="link">{meeting.race}</span></Link> <small>{meeting.when}</small></th>
                    {[meeting.his, meeting.thomas].map((place, index) => <td key={index} data-first={place === 1 ? "" : undefined}>{["", "1st", "2nd", "3rd"][place]}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="doubt">The papers print only the name. We take every M. Thomas to be the same man.</p>
            <Link href={`/articles/${milePhotographSlug}`} className="film-caption"><Cutting crop={milePhotographCaption} /></Link>
          </div>
        </div>
      </section>

      <ClippingScene step={event("railway-1937")} title="First in the mile and the quarter-mile." articles={articles} />

      <section id="picked" className="scene film-picked" data-scene data-seconds="12" aria-labelledby="picked-title">
        <div className="page">
          <p className="film-when">1938 to 1940</p>
          <h2 id="picked-title" className="grand">Picked again and again.</h2>
          <p className="film-note">These are team lists, printed before each race, so we don&rsquo;t know how he finished.</p>
          <ol>
            {picked.map((item, index) => (
              <li key={item.id} id={item.id} style={{ "--n": index } as React.CSSProperties}>
                <Link href={`/articles/${item.sources[0]}`} className="cutting"><Cutting crop={item.crop} /></Link>
                <p className="film-when">{item.when}{item.place ? `, ${item.place}` : ""}</p>
                <h3>{item.headline}</h3>
                <p>{typeset(item.text)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <ClippingScene step={event("railway-1940")} title="Champion of the railway sports." articles={articles} />

      <section id="silence" className="scene scene-long film-silence" data-scene data-seconds="6" aria-labelledby="silence-title">
        <div className="stage">
          <div>
            <h2 id="silence-title" className="grand">1941 to 1948</h2>
            <p>Nothing. The archive holds no clipping from these eight years. If you know where he was, <Link className="link" href="/remember">please tell us</Link>.</p>
          </div>
        </div>
      </section>

      <ClippingScene step={event("cup-1949")} title="A cup for the women." articles={articles} />
      <ClippingScene step={event("hockey-1953")} id="maybe-him" title="Is this him, playing hockey?" articles={articles}>
        <p id="tour-1949"><Link id="hockey-1953" className="link" href="/timeline#tour-1949">He may also be on a list for Singapore, Christmas 1949</Link></p>
      </ClippingScene>

      <section id="places" className="scene film-places" data-scene data-seconds="10" aria-labelledby="places-title">
        <div className="page">
          <h2 id="places-title" className="grand">Across Malaya.</h2>
          <p className="film-note">
            When a result says where he ran, it was in Kuala Lumpur. He was also picked for races at Seremban and Ipoh. The
            Singapore tour of 1949 may have been another man.
          </p>
          <PlacesMap />
        </div>
      </section>

      {faces.length > 0 && (
        <section id="photographs" className="scene film-faces" data-scene data-seconds="9" aria-labelledby="faces-title">
          <div className="page">
            <h2 id="faces-title" className="grand">Not everything unknown is lost.</h2>
            <p className="film-note">
              These came down through the family without names or dates. Nobody has yet said that Saroop Singh is in any of
              them.
            </p>
            <ul>
              {faces.map((record, index) => {
                const size = record.display?.find(item => item.width >= 600) || record.display?.at(-1);
                return (
                  <li key={record.id} style={{ "--n": index } as React.CSSProperties}>
                    <Link href={`/gallery/${record.id}`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={size?.src || record.originalImageUrl} width={size?.width} height={size?.height} alt={record.title} loading="lazy" decoding="async" />
                    </Link>
                  </li>
                );
              })}
            </ul>
            <p><Link href="/gallery" className="button button-marker">Open the photographs</Link></p>
          </div>
        </section>
      )}

      {memories.length > 0 && (
        <section id="remembered" className="scene film-memories" data-scene data-seconds="12" aria-labelledby="remembered-title">
          <div className="page">
            <h2 id="remembered-title" className="grand">What people remember.</h2>
            <p className="film-note">These are memories, sent to the family in each person&rsquo;s own words.</p>
            <Memories memories={memories.slice(0, MEMORIES_HERE)} short />
            <p className="mt-9"><Link className="button button-marker" href="/remember#remembered">{memories.length > MEMORIES_HERE ? `Read all ${memories.length} memories` : "Read them in full"}</Link></p>
          </div>
        </section>
      )}

      <section id="unfinished" className="scene film-end" data-scene data-seconds="8" aria-labelledby="end-title">
        <div className="page">
          <div>
            <h2 id="end-title" className="grand">Who can you return a name to?</h2>
            <p className="film-note">
              No clipping says where he was born or when he died, what his work on the railway was, or{" "}
              <Link id="malayan-1937" className="link" href="/timeline#malayan-1937">whether he ran for the Malayan title</Link> in 1937. One line from you is enough. It goes to the family first, and nothing appears here
              until they have read it.
            </p>
            <p className="film-buttons">
              <Link href="/remember" className="button button-marker">Add a memory</Link>
              <ShareLink path="/" label="Send his story" className="button film-quiet" text="Saroop Singh set the Selangor half-mile record in Kuala Lumpur in 1937. His family is collecting what people remember of him." />
            </p>
            <p className="film-note"><Link className="link" href="/timeline">Every step with its clippings</Link></p>
          </div>
          <div className="hidden min-[900px]:block"><ArchiveQr value={`${SITE_ORIGIN}/remember`} label="Scan to add a memory from a phone" size={200} /></div>
        </div>
      </section>
    </Film>
  );
}
