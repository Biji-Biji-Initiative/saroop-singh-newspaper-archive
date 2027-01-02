import type { Metadata } from "next";
import Link from "next/link";
import { portrait } from "@/data/knowledge/chapters";
import { getPeopleIndex } from "@/lib/people";

export const metadata: Metadata = {
  title: "People",
  description: "Everyone the clippings about Saroop Singh name more than once, with the clippings that name them.",
  alternates: { canonical: "/people" },
};

/** The men he ran against, as the results print them. */
const rivals = [
  { slug: "m-thomas", words: "Beat him in the mile in 1936, and came behind him in 1937." },
  { slug: "fauja-singh", words: "Held the Selangor half-mile record until Saroop Singh took it." },
  { slug: "mewa-singh", words: "Second behind him in the record half-mile." },
];

function Names({ people }: { people: Awaited<ReturnType<typeof getPeopleIndex>> }) {
  return (
    <ul className="mt-6 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
      {people.map(person => (
        <li key={person.slug} className="border-t border-rule">
          <Link href={`/people/${person.slug}`} className="group flex min-h-14 items-baseline justify-between gap-4 py-3">
            <span className="headline text-3xl"><span className="group-hover:bg-marker">{person.name}</span></span>
            <span className="gothic shrink-0 text-lg text-lead">{person.articles.length} clippings</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default async function PeoplePage() {
  const people = await getPeopleIndex();
  const saroop = people.find(person => person.slug === "saroop-singh");
  const again = people.filter(person => person.slug !== "saroop-singh" && person.articles.length >= 2);
  return (
    <main>
      <header className="opening">
        <div className="page">
          <h1 className="grand">People named in the archive.</h1>
          <p className="premiere-lead">
            The names are as the newspapers printed them. Two spellings can be one person, and one name can be two people, so
            we haven&rsquo;t joined any of them up.
          </p>
        </div>
      </header>
      <div className="page pb-20 pt-8 sm:pt-12">
        {saroop && (
          <Link href="/people/saroop-singh" className="group grid grid-cols-[7.5rem_minmax(0,1fr)] overflow-hidden rounded-3xl bg-ink text-sheet sm:grid-cols-[16rem_minmax(0,1fr)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={portrait.src} width={portrait.width} height={portrait.height} alt={portrait.reads} className="h-full w-full object-cover object-top grayscale" />
            <span className="self-center p-5 sm:p-10">
              <strong className="headline block text-5xl sm:text-7xl">Saroop <em className="text-marker">Singh</em></strong>
              <span className="mt-3 block">The runner. {saroop.articles.length} clippings name him.</span>
            </span>
          </Link>
        )}
        <h2 className="headline mt-14 text-4xl sm:text-6xl">The men he ran against</h2>
        <ul className="mt-6 grid gap-x-10 sm:grid-cols-3">
          {rivals.map(({ slug, words }) => {
            const rival = people.find(person => person.slug === slug);
            return rival && (
              <li key={slug} className="border-t-[3px] border-ink">
                <Link href={`/people/${slug}`} className="group block py-4">
                  <span className="headline text-4xl"><span className="group-hover:bg-marker">{rival.name}</span></span>
                  <span className="mt-2 block">{words}</span>
                </Link>
              </li>
            );
          })}
        </ul>
        <h2 className="headline mt-14 text-4xl sm:text-6xl">Named more than once</h2>
        <Names people={again.slice(0, 12)} />
        {again.length > 12 && (
          <details className="mt-4">
            <summary className="inline-flex min-h-12 cursor-pointer items-center text-xl"><span className="link">The other {again.length - 12} names</span></summary>
            <Names people={again.slice(12)} />
          </details>
        )}
        <p className="mt-10 max-w-[38rem]">
          {people.length} names are printed in all. <Link className="link" href="/articles">Search the clippings</Link> for any of
          the others.
        </p>
        <p className="doubt mt-8 max-w-[38rem]">
          We haven&rsquo;t drawn a family tree. No clipping names Saroop Singh&rsquo;s parents, wife, brothers, sisters or
          children, and a shared surname proves nothing. <Link className="link" href="/remember">If you know, please tell us</Link>.
        </p>
      </div>
    </main>
  );
}
