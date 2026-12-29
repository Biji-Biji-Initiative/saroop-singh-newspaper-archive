import type { Metadata } from "next";
import { citation } from "@/components/clipping";
import { cropBySlug } from "@/data/knowledge/chapters";
import { getAllArticles } from "@/lib/articles";
import { ClippingList, type ClippingRow } from "./clipping-list";

export const metadata: Metadata = {
  title: "The clippings, 1936 to 1954",
  description: "Every newspaper clipping in the archive that names Saroop Singh, with the scan, its words typed out and what we can't tell from it.",
  alternates: { canonical: "/articles" },
};

export default async function ArticlesPage() {
  const articles = [...(await getAllArticles())].sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999"));
  const rows: ClippingRow[] = articles.map(article => ({
    slug: article.slug,
    title: article.title,
    cite: citation(article),
    year: article.date ? article.date.slice(0, 4) : "No date",
    words: [article.title, article.headline, citation(article), article.location, article.content, ...(article.people || [])]
      .join(" ").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " "),
    crop: cropBySlug[article.slug] || null,
  }));

  return (
    <main className="page pb-20 pt-6 sm:pt-10">
      <h1 className="headline text-6xl sm:text-8xl">{rows.length} clippings, oldest first</h1>
      <p className="mt-4 max-w-[38rem]">
        Each one opens the scan, with its words typed out beside it.
      </p>
      <ClippingList rows={rows} />
    </main>
  );
}
