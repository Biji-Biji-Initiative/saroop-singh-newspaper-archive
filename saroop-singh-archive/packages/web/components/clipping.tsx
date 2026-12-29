import Link from "next/link";
import type { ReactNode } from "react";
import type { Crop } from "@/data/knowledge/chapters";
import type { Article } from "@/types";

const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export function readableDate(iso?: string) {
  const [year, month, day] = (iso || "").split("-").map(Number);
  return year && month && day ? `${day} ${months[month - 1]} ${year}` : "";
}

/** "The Straits Times, 18 July 1936, page 14", or what we can say when the clipping carries no date. */
export function citation(article: Pick<Article, "publication" | "date" | "page">) {
  const known = article.publication && !/unknown|not visible/i.test(article.publication);
  const date = readableDate(article.date);
  if (!known && !date) return "Newspaper and date not shown";
  return [
    known ? article.publication : "Newspaper not known",
    date || "date not known",
    article.page ? `page ${article.page}` : "",
  ].filter(Boolean).join(", ");
}

/** Sets "6 4/5" the way a 1937 results column did. */
export function withFifths(text: string): ReactNode {
  return text.split(/(\d+ [1-4]\/5)/).map((part, index) => {
    if (index % 2 === 0) return part;
    const [whole, fifths] = part.split(" ");
    return <span key={index} className="whitespace-nowrap">{whole}<span className="fifths">{fifths}</span></span>;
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

export function SourceLinks({ articles }: { articles: Article[] }) {
  return (
    <ul className="gothic space-y-0 text-xl">
      {articles.map(article => (
        <li key={article.slug}>
          <Link href={`/articles/${article.slug}`} className="inline-block min-h-11 py-2">
            <span className="link">{citation(article)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
