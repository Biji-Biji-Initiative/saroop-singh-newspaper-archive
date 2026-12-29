import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Children, type ReactNode } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import { Cutting, citation } from "@/components/clipping";
import scans from "@/content/scans.json";
import { cropBySlug, portrait, portraitSlug, wholePageSlug } from "@/data/knowledge/chapters";
import { getAllArticles, getArticleBySlug, getWithdrawnArticles, getWithdrawnCanonicalSlug } from "@/lib/articles";
import { ScanViewer } from "./evidence-lens";

type Props = { params: Promise<{ slug: string }> };
type Scan = { width: number; height: number; name?: number[] };

/** Marks his name wherever it is typed, as the library's search marks it on the scan. */
function markName(children: ReactNode): ReactNode {
  return Children.map(children, child =>
    typeof child !== "string" ? child : child.split(/(Saroop\s+Singh)/i).map((part, index) =>
      index % 2 ? <mark key={index} className="marked">{part}</mark> : part,
    ),
  );
}

/** The paragraphs that name him, when a long report takes a while to reach him. */
function aboutHim(content: string) {
  const named = /Saroop\s+Singh/i;
  if (content.search(named) < 1500) return null;
  return content.split(/\n\s*\n/).filter(paragraph => named.test(paragraph)).join("\n\n");
}

const typed: Components = {
  p: ({ children }) => <p>{markName(children)}</p>,
  li: ({ children }) => <li>{markName(children)}</li>,
  strong: ({ children }) => <strong>{markName(children)}</strong>,
  em: ({ children }) => <em>{markName(children)}</em>,
  th: ({ children }) => <th>{markName(children)}</th>,
  td: ({ children }) => <td>{markName(children)}</td>,
};

// Every clipping page is prepared when the site is built. Any other address is a 404.
export const dynamicParams = false;

export async function generateStaticParams() {
  const published = (await getAllArticles()).map(article => article.slug);
  return [...published, ...getWithdrawnArticles()].map(slug => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);
  if (!article) return { title: "Clipping moved", robots: { index: false } };
  return {
    title: article.title,
    description: article.summary || article.content.slice(0, 160),
    alternates: { canonical: `/articles/${slug}` },
  };
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const canonicalSlug = getWithdrawnCanonicalSlug(slug);
  if (canonicalSlug) permanentRedirect(`/articles/${canonicalSlug}`);
  const article = await getArticleBySlug(slug);
  if (!article) notFound();

  const when = (entry: { date?: string; placed?: string }) => entry.date || entry.placed || "";
  const all = [...(await getAllArticles())].filter(when).sort((a, b) => when(a).localeCompare(when(b)));
  const index = all.findIndex(entry => entry.slug === slug);
  const earlier = index > 0 ? all[index - 1] : null;
  const later = index >= 0 ? all[index + 1] : null;
  const passage = aboutHim(article.content);
  const scan = (scans as Record<string, Scan>)[article.image?.split("/").pop() || ""];
  // Above the whole-page scan a cutting would only show the same picture twice.
  const crop = slug === portraitSlug ? portrait : slug === wholePageSlug ? undefined : cropBySlug[slug];

  return (
    <main className="page pb-16 pt-6 sm:pt-10">
      <article>
        <header className="max-w-4xl">
          <p className="gothic text-xl">{citation(article)}</p>
          <h1 className="headline mt-2 text-5xl sm:text-7xl">{article.title}</h1>
          {article.summary && article.summary !== article.title && <p className="mt-4 max-w-[38rem] text-xl">{article.summary}</p>}
        </header>

        {crop && (
          <div className="cutting mt-7 max-w-2xl">
            <Cutting crop={crop} eager />
          </div>
        )}

        <div className="mt-12 grid gap-12 min-[900px]:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] min-[900px]:items-start">
          <section aria-labelledby="scan">
            <h2 id="scan" className="headline mb-4 text-4xl">The whole clipping</h2>
            {scan && article.image ? (
              <ScanViewer
                image={article.image}
                width={scan.width}
                height={scan.height}
                name={scan.name as [number, number, number, number] | undefined}
                alt={`Scan of the clipping. ${article.headline ? `Headline: ${article.headline}.` : ""} Its words are typed out on this page.`}
              />
            ) : (
              <p>There is no scan of this one.</p>
            )}
          </section>

          <div className="space-y-12">
            <section aria-labelledby="words">
              <h2 id="words" className="headline mb-4 text-4xl">What it says</h2>
              {article.headline && <p className="gothic mb-3 text-2xl">{article.headline}</p>}
              {passage ? (
                <>
                  <p className="mb-3">The part about him:</p>
                  <div className="typed"><ReactMarkdown components={typed}>{passage}</ReactMarkdown></div>
                  <details className="mt-5">
                    <summary className="button cursor-pointer">Read the whole column</summary>
                    <div className="typed mt-5"><ReactMarkdown components={typed}>{article.content}</ReactMarkdown></div>
                  </details>
                </>
              ) : (
                <div className="typed"><ReactMarkdown components={typed}>{article.content}</ReactMarkdown></div>
              )}
              <p className="mt-5 text-base text-lead">Typed out from the scan. If the two disagree, trust the scan.</p>
            </section>
            {article.doubts && article.doubts.length > 0 && (
              <section aria-labelledby="doubts">
                <h2 id="doubts" className="headline mb-4 text-4xl">What we can&rsquo;t tell from it</h2>
                <ul className="space-y-3">
                  {article.doubts.map(doubt => <li key={doubt} className="doubt">{doubt}</li>)}
                </ul>
              </section>
            )}
            <p className="no-print">
              <Link className="button" href={`/remember?clipping=${encodeURIComponent(slug)}`}>Add or correct something</Link>
            </p>
          </div>
        </div>
      </article>

      <nav aria-label="Other clippings" className="no-print mt-16 grid gap-6 border-t-[3px] border-ink pt-6 sm:grid-cols-2">
        {earlier ? (
          <Link href={`/articles/${earlier.slug}`} className="block">
            <span className="gothic block text-xl">Before this: {citation(earlier)}</span>
            <span className="link">{earlier.title}</span>
          </Link>
        ) : later ? <span /> : (
          <Link className="gothic inline-flex min-h-11 items-center text-2xl" href="/articles"><span className="link">All the clippings</span></Link>
        )}
        {later && (
          <Link href={`/articles/${later.slug}`} className="block sm:text-right">
            <span className="gothic block text-xl">After this: {citation(later)}</span>
            <span className="link">{later.title}</span>
          </Link>
        )}
      </nav>
    </main>
  );
}
