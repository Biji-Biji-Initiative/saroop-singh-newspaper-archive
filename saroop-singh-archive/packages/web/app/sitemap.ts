import type { MetadataRoute } from "next";
import { getAllArticles } from "@/lib/articles";
import { SITE_ORIGIN as origin } from "@/lib/site";

/** The photographs and the unanswered questions ask search engines to leave them out, so they are not listed here. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const articles = await getAllArticles();
  return [
    ...["", "/half-mile", "/timeline", "/people", "/people/saroop-singh", "/articles", "/remember", "/contribute", "/family-day", "/methodology", "/about", "/privacy"].map(path => ({ url: `${origin}${path}` })),
    ...articles.map(article => ({ url: `${origin}/articles/${article.slug}` })),
  ];
}
