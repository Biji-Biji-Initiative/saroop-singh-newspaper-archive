import type { Metadata } from "next";
import Link from "next/link";
import { ArchiveQr } from "@/components/archive-qr";
import { Cutting, SourceLinks, withFifths } from "@/components/clipping";
import { Film, type Chapter } from "@/components/film";
import { FamilyWords } from "@/components/family-words";
import { Memories } from "@/components/memories";
import { PlacesMap } from "@/components/places-map";
import { ShareLink } from "@/components/share-family";
import scans from "@/content/scans.json";
import {
  life,
  milePhotograph,
  portrait,
  portraitSlug,
  recordHeadline,
  wholePageSlug,
  withThomas,
  type Crop,
  type LifeEvent,
} from "@/data/knowledge/chapters";
import { getAllArticles } from "@/lib/articles";
import { listPublicGalleryRecords } from "@/lib/public-gallery";
import { forTheFilm, listPublicMemories } from "@/lib/public-memories";
import { SITE_ORIGIN } from "@/lib/site";
import { isPrinted } from "@/lib/viewer-photographs";
import { typeset } from "@/lib/words";
import type { Article } from "@/types";
import { Race } from "./half-mile/race";

export const revalidate = 3600;

export const metadata: Metadata = { alternates: { canonical: "/" } };

/** `paper` is the newspaper within the scan, without the library's own buttons and the empty page around it. */
type Scan = { width: number; height: number; name?: number[]; names?: number[][]; paper?: number[][] };

/** The film opens with his face and the day he is remembered for, and then tells the rest in order. */
const chapters: Chapter[] = [
  { id: "opening", label: "Saroop Singh" },
  { id: "face", label: "1937, his face" },
  { id: "their-words", label: "From the family" },
  { id: "half-mile-1937", label: "1937, the race" },
  { id: "record", label: "1937, the record" },
  { id: "picked", label: "1938 to 1940, picked" },
  { id: "thomas", label: "He and M. Thomas" },
  { id: "railway-1940", label: "1940, champion" },
  { id: "silence", label: "1941 to 1954" },
  { id: "places", label: "The places" },
  { id: "photographs", label: "The photographs" },
  { id: "remembered", label: "What people remember" },
  { id: "unfinished", label: "Your turn" },
];

const event = (id: string) => life.find(item => item.id === id) as LifeEvent;

/** Where the camera ends, when that is not the whole of the newspaper: the column with the headline and his picture. */
const closer: Record<string, number[]> = { [wholePageSlug]: [432, 46, 634, 404] };

/** The lines about him in each clipping. The camera ends on them, and the rest of the paper goes dark. */
const passage: Record<string, number[]> = {
  "1940-08-07_straits-times_st-john-ambulance-brigade-sports-saroop-singh": [58, 657, 476, 703],
};

/** The version in the film: of the seventeen made of this photograph, the closest to it. */
const COLOUR = "560f26bc";
/** And of the two runners, the one in which both stand exactly as in the newspaper. */
const PAIR_COLOUR = "5cf423d2";

/** A newspaper page that the film flies over, from the whole of it to his name. */
function Page({ article }: { article?: Article }) {
  if (!article?.image) return null;
  const scan = (scans as Record<string, Scan>)[article.image.split("/").pop() || ""];
  const name = scan?.names?.[0] || scan?.name;
  if (!scan || !name) return null;
  const paper = scan.paper?.[0] || [0, 0, scan.width, scan.height];
  const lines = passage[article.slug];
  const corners = ([x0, y0, x1, y1]: number[]) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]].map(([x, y]) => `${x}px ${y}px`).join(", ");
  return (
    // The whole scan, at its own size: the camera does the rest.
    <div
      className="film-page"
      data-name={name.join(",")}
      data-paper={paper.join(",")}
      data-closer={closer[article.slug]?.join(",")}
      data-passage={lines?.join(",")}
      style={{ width: scan.width, height: scan.height, clipPath: `inset(${paper[1]}px ${scan.width - paper[2]}px ${scan.height - paper[3]}px ${paper[0]}px)` }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={article.image} width={scan.width} height={scan.height} alt="" loading="lazy" decoding="async" />
      <span className="film-dim" style={lines && { clipPath: `polygon(evenodd, ${corners(paper)}, ${corners(lines)})` }} />
    </div>
  );
}

/** What the clipping leaves open, one tap away. */
function Doubt({ children }: { children: React.ReactNode }) {
  return (
    <details className="film-doubt">
      <summary><span className="link">How sure is this?</span></summary>
      <p>{children}</p>
    </details>
  );
}

/** One clipping fills the screen, then what it says. */
function ClippingScene({ step, id = step.id, title, articles, headline, children }: {
  step: LifeEvent;
  id?: string;
  title: string;
  articles: Map<string, Article>;
  /** A sharper cutting of the same report, laid on the page once the camera is there. */
  headline?: Crop;
  children?: React.ReactNode;
}) {
  // Time to look, and then to read the words.
  const seconds = Math.min(8, 3 + Math.round(`${title} ${step.text}`.split(/\s+/).length / 4));
  const sources = step.sources.map(slug => articles.get(slug)).filter((article): article is Article => Boolean(article));
  return (
    <section id={id} className="scene scene-long" data-scene data-seconds={seconds} aria-labelledby={`${id}-title`}>
      <div className="stage">
        <Page article={sources[0]} />
        {headline && <div className="film-headline cutting"><Cutting crop={headline} /></div>}
        <div className="film-words">
          <p className="film-when">{step.when}{step.place ? `, ${step.place}` : ""}</p>
          <h2 id={`${id}-title`} className="grand">{title}</h2>
          {step.result && <p className="film-result">{withFifths(step.result)}</p>}
          <p>{typeset(step.text)}</p>
          {step.doubt && <Doubt>{typeset(step.doubt)}</Doubt>}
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
  /** One of the family's colour versions, with the photograph it was made from. */
  const inColour = (sha: string) => {
    const record = records.find(item => item.studies.some(study => study.outputSha256?.startsWith(sha)));
    const study = record?.studies.find(item => item.outputSha256?.startsWith(sha));
    return record && study && {
      id: record.id,
      original: record.display?.at(-1)?.src || record.originalImageUrl,
      colour: study.display?.at(-1)?.src || study.url,
      count: record.studies.length,
    };
  };
  const face = inColour(COLOUR);
  const pair = inColour(PAIR_COLOUR);
  // Of the family's own photographs the film shows only the originals.
  const faces = records.filter(record => !isPrinted(record) && !/group/i.test(record.title)).slice(0, 3);
  const { own, others } = forTheFilm(memories);
  const missing = [!faces.length && "photographs", !own && "their-words", !others.length && "remembered"];
  const shown = chapters.filter(({ id }) => !missing.includes(id));

  return (
    <Film chapters={shown}>
      <section id="opening" className="scene film-opening" data-scene data-hold data-seconds="2.4">
        <div className="stage">
          {/* The first picture on the page: fetched at once. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="film-face" src={portrait.src} width={portrait.width} height={portrait.height} alt={portrait.reads} fetchPriority="high" />
          <div className="film-title">
            <h1 className="grand">Saroop <em>Singh</em></h1>
            <p className="film-tag">A runner in the record. A family memory.</p>
            <p className="film-first">
              He ran for Selangor, the state around Kuala Lumpur. In July 1937 he broke its record for the half-mile.
            </p>
            <p className="film-buttons">
              <a href="#half-mile-1937" data-play className="button button-marker">Play his story</a>
              <Link href="/gallery" className="button film-quiet">Photographs</Link>
              <span className="film-length">{own?.voice ? "Two minutes, with a voice from the family" : "A minute and a half, no sound"}. Kept by his family.</span>
            </p>
            <p className="film-credit"><span>The Straits Times, 1937. </span>The grey marks are the newspaper library&rsquo;s.</p>
          </div>
        </div>
      </section>

      {/* After Play: the same face again, and it turns to colour. */}
      <section id="face" className="scene scene-long" data-scene data-match data-still="0.3" data-seconds="9" data-flight="8" aria-labelledby="face-title">
        <div className="stage">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="film-photograph" src={face?.original || portrait.src} width={706} height={894} alt={portrait.reads} loading="lazy" decoding="async" />
          {face && (
            <>
              {/* Two pictures in the film were made by a program. They say so on the picture and in the words. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="film-photograph film-colour" src={face.colour} width={896} height={1152} alt="The same photograph redrawn in colour by an AI program." loading="lazy" decoding="async" />
              <p className="film-ai">AI version</p>
            </>
          )}
          <div className="film-words">
            <p className="film-when">Monday 19 July 1937</p>
            <h2 id="face-title" className="grand">His face in the paper.</h2>
            <p>
              Two days earlier he had broken a record.
              {face && (
                <>
                  {" "}The family asked an AI program to imagine him in colour.{" "}
                  <Link className="link film-more" href={`/gallery/${face.id}`}>See all {face.count} versions</Link>
                </>
              )}
            </p>
            <p className="film-more">The grey marks on the picture are from the newspaper library&rsquo;s scan.</p>
            <div className="film-sources"><SourceLinks articles={[articles.get(portraitSlug)].filter((article): article is Article => Boolean(article))} /></div>
          </div>
        </div>
      </section>

      {own && (
        <section id="their-words" className="scene scene-long" data-scene data-seconds={Math.min(18, 5 + Math.round(own.words.split(/\s+/).length / 3))} aria-labelledby="their-words-title">
          <FamilyWords {...own} picture={portrait} titleId="their-words-title" more="/remember#remembered" />
        </section>
      )}

      <section id="half-mile-1937" className="scene film-race" data-scene data-seconds="16" aria-labelledby="race-title">
        <div className="page">
          <div>
            <p className="film-when">{event("half-mile-1937").when}, Kuala Lumpur</p>
            <h2 id="race-title" className="grand">Two laps against the old record.</h2>
            <p className="film-note">
              Fauja Singh held it, at {withFifths("2 min 7 4/5 sec")}. <Link className="link" href="/half-mile">How four papers told it</Link>
            </p>
          </div>
          <Race />
        </div>
      </section>

      <ClippingScene
        step={{
          ...event("half-mile-1937"),
          when: "Monday 19 July 1937",
          place: undefined,
          text: "“A beautifully easy action and an effortless stride with plenty in reserve at the finish,” wrote the Straits Times.",
          sources: [wholePageSlug],
        }}
        id="record"
        title="A State record."
        headline={recordHeadline}
        articles={articles}
      >
        <p id="mile-1937" className="film-more">He had won the mile on Friday and the half-mile on Saturday.</p>
      </ClippingScene>

      <section id="picked" className="scene scene-long film-picked" data-scene data-seconds="6.5" data-flight="4.5" aria-labelledby="picked-title">
        <div className="stage">
          <ol>
            {picked.map((item, index) => (
              <li key={item.id} id={item.id} style={{ "--n": index } as React.CSSProperties}>
                <Link href={`/articles/${item.sources[0]}`} className="cutting"><Cutting crop={item.crop} /></Link>
                <p>{item.when.replace(/^Saturday |^Sunday /, "")}</p>
              </li>
            ))}
          </ol>
          <div className="film-words">
            <p className="film-when">1938 to 1940</p>
            <h2 id="picked-title" className="grand">Picked again and again.</h2>
            <p>
              The relay for Selangor, three races at the championships, cross-country to Ipoh. These lists were printed before
              each race, so we don&rsquo;t know how he finished.
            </p>
            <p className="film-more"><Link className="link" href="/timeline#year-1938">Read each one</Link></p>
          </div>
        </div>
      </section>

      <section id="thomas" className="scene scene-long" data-scene data-still="0.3" data-seconds="10" data-flight="8.5" aria-labelledby="thomas-title">
        <div className="stage">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="film-photograph film-pair" src={milePhotograph.src} width={milePhotograph.width} height={milePhotograph.height} alt={milePhotograph.reads} loading="lazy" decoding="async" />
          {pair && (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="film-photograph film-pair film-colour" src={pair.colour} width={896} height={1152} alt="The same photograph redrawn in colour by an AI program." loading="lazy" decoding="async" />
              <p className="film-ai">AI version</p>
            </>
          )}
          <div className="film-words">
            <p className="film-when">1936 to 1940</p>
            <h2 id="thomas-title" className="grand">The man beside him.</h2>
            <p id="mile-1936">
              M. Thomas, on the left, beat him in the mile in 1936. Here Saroop Singh, number 48, has beaten Thomas. In 1940 the two
              are in the same team.{pair && " The colours are an AI program’s."}{" "}
              {pair && <Link className="link film-more" href={`/gallery/${pair.id}`}>See all {pair.count} versions</Link>}
            </p>
            <p className="film-more min-[900px]:hidden"><Link className="link" href="/people/m-thomas">Their three races</Link></p>
            <table className="film-table film-more max-[899px]:hidden">
              <thead><tr><td /><th scope="col">Saroop Singh</th><th scope="col">M. Thomas</th></tr></thead>
              <tbody>
                {withThomas.map(meeting => (
                  <tr key={meeting.source}>
                    <th scope="row"><Link href={`/articles/${meeting.source}`}><span className="link">{meeting.race}, {meeting.year}</span></Link> <small>{meeting.when}</small></th>
                    {[meeting.his, meeting.thomas].map((place, index) => <td key={index} data-first={place === 1 ? "" : undefined}>{["", "1st", "2nd", "3rd"][place]}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
            <Doubt>The papers print only the name. We take every M. Thomas to be the same man.</Doubt>
          </div>
        </div>
      </section>

      <ClippingScene
        step={{
          ...event("railway-1940"),
          text: "In 1937 he won the mile and the quarter-mile here and, said the Free Press, “ran beautifully”. Three years later he took the cup.",
          sources: [...event("railway-1940").sources, event("railway-1937").sources[0]],
        }}
        title="Champion of the railway sports."
        articles={articles}
      >
        <span id="railway-1937" />
      </ClippingScene>

      <section id="silence" className="scene scene-long film-picked film-gap" data-scene data-seconds="11" data-flight="7.5" aria-labelledby="silence-title">
        <div className="stage">
          <div className="film-nothing">
            <p className="film-when">1941 to 1948</p>
            <h2 id="silence-title" className="grand">Nothing.</h2>
            <p>
              Japan invaded Malaya in December 1941 and held it until September 1945. The archive has no clipping of him from
              these eight years. <span className="film-more">If you know where he was, <Link className="link" href="/remember">please tell us</Link>.</span>
            </p>
          </div>
          <ol>
            {["cup-1949", "tour-1949", "hockey-1953"].map(event).map((item, index) => (
              <li key={item.id} id={item.id} style={{ "--n": index } as React.CSSProperties}>
                <Link href={`/articles/${item.sources[0]}`} className="cutting"><Cutting crop={item.crop} /></Link>
                <p>{item.when.replace(/^17 | and .*$/g, "")}</p>
              </li>
            ))}
          </ol>
          <div id="maybe-him" className="film-trace">
            <h2 className="grand">Then, is this him?</h2>
            <p>
              A Saroop Singh of the Malayan Railway gave a cup for Sikh women&rsquo;s sports, and the railway fits. The other
              two print only the name.
            </p>
            <p className="film-more"><Link className="link" href="/timeline#cup-1949">Read each one</Link></p>
          </div>
        </div>
      </section>

      <section id="places" className="scene film-places" data-scene data-hold data-seconds="6.5" aria-labelledby="places-title">
        <div className="page">
          <h2 id="places-title" className="grand">Across Malaya.</h2>
          <p className="film-note">
            He raced in Kuala Lumpur, and was picked for Seremban and Ipoh. In Singapore it may have been another man.
          </p>
          <PlacesMap />
        </div>
      </section>

      {faces.length > 0 && (
        <section id="photographs" className="scene film-faces" data-scene data-seconds="7" aria-labelledby="faces-title">
          <div className="page">
            <h2 id="faces-title" className="grand">Do you know these faces?</h2>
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

      {others.length > 0 && (
        <section id="remembered" className="scene film-memories" data-scene data-seconds="12" aria-labelledby="remembered-title">
          <div className="page">
            <h2 id="remembered-title" className="grand">What people remember.</h2>
            <p className="film-note">These are memories, sent to the family in each person&rsquo;s own words.</p>
            <Memories memories={others} short />
            <p className="mt-9"><Link className="button button-marker" href="/remember#remembered">{`All ${memories.length} memories`}</Link></p>
          </div>
        </section>
      )}

      <section id="unfinished" className="scene film-end" data-scene data-hold data-seconds="8" aria-labelledby="end-title">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="film-face" src={portrait.src} width={portrait.width} height={portrait.height} alt="" loading="lazy" decoding="async" />
        <div className="film-title">
          <h2 id="end-title" className="grand">Did anyone ever tell you about him?</h2>
          <p className="film-first">
            One line is enough: what he was like, where he worked, how he laughed. The family reads it first. Never met him?
            Send his story to somebody who did.
          </p>
          <p className="film-buttons">
            <Link href="/remember" className="button button-marker">Add a memory</Link>
            <ShareLink path="/" label="Send his story" className="button film-quiet" text="Saroop Singh set the Selangor half-mile record in Kuala Lumpur in 1937. His family is collecting what people remember of him." />
          </p>
          <p className="film-first">
            No clipping says where he was born, when he died or{" "}
            <Link id="malayan-1937" className="link" href="/timeline#malayan-1937">whether he ran for the Malayan title</Link>.
          </p>
          <div className="mt-6 hidden min-[900px]:block"><ArchiveQr value={`${SITE_ORIGIN}/remember`} label="Scan to add a memory from a phone" size={112} /></div>
        </div>
      </section>
    </Film>
  );
}
