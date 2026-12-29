import { notFound, permanentRedirect } from "next/navigation";
import { getPeopleIndex } from "@/lib/people";

/** Old links to a person lead to the story or to the clippings that name them. */
export default async function PersonPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const person = (await getPeopleIndex()).find(entry => entry.slug === slug);
  if (!person) notFound();
  permanentRedirect(slug === "saroop-singh" ? "/" : `/articles?find=${encodeURIComponent(person.name)}`);
}
