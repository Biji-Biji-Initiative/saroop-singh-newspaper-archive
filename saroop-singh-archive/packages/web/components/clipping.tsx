import Link from "next/link";
import type { ReactNode } from "react";
import { cropBySlug, type Crop } from "@/data/knowledge/chapters";
import type { Article } from "@/types";

const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export function readableDate(iso?: string) {
  const [year, month, day] = (iso || "").split("-").map(Number);
  return year && month && day ? `${day} ${months[month - 1]} ${year}` : "";
}

/** "The Straits Times, 18 July 1936, page 14", or what we can say when the clipping carries no date. */
export function citation(article: Pick<Article, "publication" | "date" | "page" | "placed">) {
  const known = article.publication && !/unknown|not visible/i.test(article.publication);
  const date = readableDate(article.date);
  if (!known && !date) return article.placed ? `A newspaper we can’t name, ${readableDate(article.placed).replace(/^\d+ /, "")}` : "No newspaper or date on the clipping";
  return [
    known ? article.publication : "A newspaper we can’t name",
    date || "date not known",
    article.page ? `page ${article.page}` : "",
  ].filter(Boolean).join(", ");
}

/** Sets "6 4/5" the way a 1937 results column did, and keeps "2 min 6 4/5 sec" on one line. */
export function withFifths(text: string): ReactNode {
  return text.split(/((?:\d+ min )?\d+ [1-4]\/5(?: sec)?)/).map((part, index) => {
    if (index % 2 === 0) return part;
    const [before, fifths, after] = part.split(/ ([1-4]\/5)/);
    return <span key={index} className="whitespace-nowrap">{before}<span className="fifths">{fifths}</span>{after}</span>;
  });
}

/** Keeps "half-mile" and "all-Malayan" on one line in big type. */
export function unbroken(text: string): ReactNode {
  return text.split(/(\S+-\S+)/).map((part, index) =>
    index % 2 ? <span key={index} className="whitespace-nowrap">{part}</span> : part,
  );
}

export function Cutting({ crop, eager = false }: { crop: Crop; eager?: boolean }) {
  return (
    // The crops are small WebP files already cut to size.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={crop.src}
      width={crop.width}
      height={crop.height}
      alt={crop.reads}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      className="block h-auto w-full"
    />
  );
}

/** Clippings one under the other, each with the lines that name him. */
export function ClippingRows({ articles }: { articles: Article[] }) {
  return (
    <ul className="space-y-10">
      {articles.map(article => (
        <li key={article.slug}>
          <Link href={`/articles/${article.slug}`} className="group grid gap-3 min-[900px]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] min-[900px]:items-start min-[900px]:gap-10">
            <span className="block">
              <span className="gothic block text-lg text-lead">{citation(article)}</span>
              <span className="headline mt-1 block text-3xl sm:text-4xl"><span className="group-hover:bg-marker">{article.title}</span></span>
            </span>
            {cropBySlug[article.slug] && <span className="cutting"><Cutting crop={cropBySlug[article.slug]} /></span>}
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function SourceLinks({ articles }: { articles: Article[] }) {
  const cited = articles.map(citation);
  return (
    <ul className="gothic space-y-0 text-xl">
      {articles.map((article, index) => (
        <li key={article.slug}>
          <Link href={`/articles/${article.slug}`} className="inline-block min-h-11 py-2">
            {/* Two clippings from one newspaper page need more than the page number to tell them apart. */}
            <span className="link">{cited[index]}{cited.indexOf(cited[index]) !== cited.lastIndexOf(cited[index]) && `: ${article.title}`}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
