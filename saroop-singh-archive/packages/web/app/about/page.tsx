import type { Metadata } from "next";
import Link from "next/link";
import { Part } from "@/components/part";
import { getAllArticles } from "@/lib/articles";
import { listPublicGalleryRecords } from "@/lib/public-gallery";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "About this archive",
  description: "Where the clippings come from, how to read them, how sure we are that it is always the same man, and what earlier versions of this site got wrong.",
  alternates: { canonical: "/about" },
};

export default async function AboutPage() {
  const count = (await getAllArticles()).length;
  const hasVersions = (await listPublicGalleryRecords()).some(record => record.studies.length > 0);
  return (
    <main className="page pb-20 pt-6 sm:pt-10">
      <h1 className="headline text-6xl sm:text-8xl">About this archive</h1>
      <div className="mt-6 space-y-12">
        <div className="max-w-[46rem] space-y-4 text-xl">
          <p>
            Saroop Singh ran for Selangor in the 1930s. His family keeps this archive: {count} newspaper clippings that name him,
            and a handful of family photographs.
          </p>
          <p>
            Everything said about him here comes from a clipping, and links to it. Where the clippings disagree, or stop, the
            page says so.
          </p>
        </div>

        <Part id="reading" title="How to read a clipping">
          <p>
            The scans were found in NewspaperSG, the newspaper archive of Singapore&rsquo;s National Library. The yellow marks
            are from its search, which colours the words somebody looked for. Each page here gives the newspaper, the date and
            the page number, so you can look it up there yourself.
          </p>
          <p>We don&rsquo;t yet know who owns the copyright in the scans and the family&rsquo;s photographs.</p>
          <p>The words of each scan are typed out too. If the two disagree, trust the scan, and <Link className="link" href="/remember">tell us</Link>.</p>
          <p>
            We write that he &ldquo;won&rdquo; or &ldquo;came third&rdquo; only when a result was printed. Many clippings are
            lists of who was due to run. Those say &ldquo;named&rdquo;, &ldquo;picked&rdquo; or &ldquo;entered&rdquo;.
          </p>
        </Part>

        <Part id="same" title="Is it always the same man?">
          <p>
            In 1937, yes. The papers tie the half-mile record, the V.I.O.B.A. vest and the railway sports to one Saroop Singh.
            V.I.O.B.A. was the Victoria Institution Old Boys&rsquo; Association in Kuala Lumpur.
          </p>
          <p>
            The 1936 result gives only a name. He was third to M. Thomas, who ran against him again in 1937, so we take it to be
            him.
          </p>
          <p>From 1938 to 1940 it is very likely: the same name, the same state, the same kind of races and often the same team-mates.</p>
          <p>
            After the war we can&rsquo;t be sure. The man who gave a cup in 1949 worked for the Malayan Railway, which fits. The
            Christmas tour that year and the hockey goals of 1953 and 1954 give only a name.
          </p>
        </Part>

        <Part id="wrong" title="What we got wrong">
          <p>In December 2026 every scan was read again, and earlier versions of this site turned out to be wrong in places:</p>
          <ul className="list-[square] space-y-3 pl-5">
            <li>They said he won a St. John Ambulance contest in 1940. The Brigade only paraded. The cup was for the railway sports.</li>
            <li>They showed a report of his record dated 1957. It was from July 1937.</li>
            <li>They gave the 1936 mile a place and a meeting. The clipping shows neither.</li>
            <li>They counted some clippings two or three times. Old links to a duplicate now lead to the best copy.</li>
          </ul>
        </Part>

        {hasVersions && (
          <Part id="ai" title="Pictures made with AI">
            <p>
              The family also made versions of its photographs with AI. They are guesses, and each one says so. They are{" "}
              <Link className="link" href="/gallery">with the photographs</Link> they were made from. The film shows two of them, each with its label, and then the real photograph again.
            </p>
          </Part>
        )}

        <p className="flex flex-wrap items-center gap-x-7 gap-y-3">
          <Link className="button button-marker" href="/remember">Add a memory</Link>
          <Link className="gothic inline-flex min-h-11 items-center text-2xl" href="/articles"><span className="link">Read the clippings</span></Link>
        </p>
      </div>
    </main>
  );
}
