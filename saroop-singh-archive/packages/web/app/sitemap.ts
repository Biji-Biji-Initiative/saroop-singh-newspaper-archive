import type { MetadataRoute } from "next";
import { getAllArticles } from "@/lib/articles";
import { SITE_ORIGIN as origin } from "@/lib/site";

/** The photograph pages ask search engines to leave them out, so they are not listed here. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const articles = await getAllArticles();
  return [
    ...["", "/half-mile", "/timeline", "/articles", "/remember", "/about", "/privacy"].map(path => ({ url: `${origin}${path}` })),
    ...articles.map(article => ({ url: `${origin}/articles/${article.slug}` })),
  ];
}
