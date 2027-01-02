import type { Metadata } from "next";
import { namesOf, severalPeople, writtenAbout } from "@/lib/photograph-display";
import { listPublicGalleryRecords } from "@/lib/public-gallery";
import { forViewer, inViewingOrder, isPrinted } from "@/lib/viewer-photographs";
import { PhotographWall, type WallSection } from "./photograph-wall";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Photographs",
  description: "The family's photographs and the two newspaper pictures of Saroop Singh, with every version that was made of them.",
  alternates: { canonical: "/gallery" },
  // Nobody has confirmed who is in the family photographs, so search engines are asked to leave them out.
  robots: { index: false, follow: true },
};

const countOf = (number: number, one: string, many: string) => `${number} ${number === 1 ? one : many}`;

export default async function GalleryPage() {
  const records = inViewingOrder(await listPublicGalleryRecords());
  const printed = records.filter(isPrinted);
  const family = records.filter(record => !isPrinted(record));
  const named = family.filter(record => writtenAbout(record).people || (namesOf(record) && !severalPeople(record)));
  const unnamed = family.filter(record => !named.includes(record));
  const heIsNamed = family.some(record => /saroop/i.test(namesOf(record)));
  const inOrder = records.map(forViewer);
  const versions = inOrder.reduce((total, photograph) => total + photograph.pictures.length - 1, 0);

  const sections: WallSection[] = [
    { id: "printed", title: "Saroop Singh", words: "The newspapers printed his name under both pictures.", photographs: printed.map(record => record.id) },
    { id: "named", title: "Named by the family", words: "The family has told us who they are.", photographs: named.map(record => record.id) },
    {
      id: "unnamed",
      title: "Do you know anyone here?",
      words: `These came down through the family without names or dates.${heIsNamed ? "" : " Nobody has yet said that Saroop Singh is in any of them."} If you recognise a face, please tell us.`,
      photographs: unnamed.map(record => record.id),
    },
  ];

  return (
    <main className="premiere page pb-24 pt-7 sm:pt-16">
      <h1 className="grand grand-line">
        {countOf(inOrder.length, "photograph", "photographs")}
        {versions > 0 && <><br /> <em>{countOf(versions, "version", "versions")}</em></>}
      </h1>
      <p className="premiere-lead">
        Open one.{" "}
        <span className="reel-touch">Swipe sideways for the next photograph{versions > 0 && ", and up for the colour versions of it"}.</span>
        <span className="reel-mouse">The right arrow brings the next photograph{versions > 0 && ", and the down arrow the colour versions of it"}.</span>
        {versions > 0 && " Each says how it was made."}
      </p>
      {inOrder.length === 0 ? <p className="mt-10">There are none on show at the moment.</p> : <PhotographWall photographs={inOrder} sections={sections} />}
    </main>
  );
}
