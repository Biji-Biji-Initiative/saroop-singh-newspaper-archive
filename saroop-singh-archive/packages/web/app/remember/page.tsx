import type { Metadata } from "next";
import { getAllArticles } from "@/lib/articles";
import { displaySizes } from "@/lib/photograph-display";
import { listPublicGalleryRecords } from "@/lib/public-gallery";
import { listPublicMemories } from "@/lib/public-memories";
import { inViewingOrder, isPrinted } from "@/lib/viewer-photographs";
import { Cutting } from "@/components/clipping";
import { Memories } from "@/components/memories";
import { ShareLink } from "@/components/share-family";
import { portrait, portraitCaption } from "@/data/knowledge/chapters";
import { MemoryRoom } from "./memory-room";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Add a memory",
  description: "Tell Saroop Singh's family what you remember. One line is enough, and nothing is published until they have read it.",
  alternates: { canonical: "/remember" },
};

export default async function RememberPage() {
  const [records, articles, memories] = await Promise.all([listPublicGalleryRecords(), getAllArticles(), listPublicMemories()]);
  // The faces without a name come first. The newspapers already named the two that were printed.
  const inOrder = inViewingOrder(records);
  const photos = [...inOrder.filter(record => !isPrinted(record)), ...inOrder.filter(isPrinted)].map(record => {
    const sizes = displaySizes(record.original.sha256);
    const best = sizes?.[Math.min(1, sizes.length - 1)];
    return {
      id: record.id,
      title: record.title,
      src: best?.src || record.originalImageUrl,
      width: best?.width || record.original.width || 1200,
      height: best?.height || record.original.height || 900,
    };
  });

  return (
    <main className="page pb-20 pt-6 sm:pt-10">
      <h1 className="headline text-6xl sm:text-8xl">Add a memory</h1>
      <p className="mt-4 max-w-[36rem]">
        Something you saw, something you were told, or a name for a face. One line is enough.
      </p>
      <div className="min-[900px]:grid min-[900px]:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] min-[900px]:items-start min-[900px]:gap-16">
        <MemoryRoom portrait={{ src: portrait.src, width: portrait.width, height: portrait.height }} photos={photos} clippings={articles.map(article => ({ slug: article.slug, title: article.title }))} />
        <aside className="mt-14 border-t-[3px] border-ink pt-6 min-[900px]:mt-8 min-[900px]:border-0 min-[900px]:pt-0" aria-labelledby="start">
          {/* On a phone the form comes first and his picture is one tap away, so it is left out there. */}
          <div className="hidden min-[900px]:block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="halftone" src={portrait.src} width={portrait.width} height={portrait.height} alt={portrait.reads} loading="lazy" decoding="async" />
            <div className="bg-sheet p-3"><Cutting crop={portraitCaption} /></div>
          </div>
          <h2 id="start" className="headline text-4xl min-[900px]:mt-8">If you don&rsquo;t know where to start</h2>
          <ul className="mt-4 space-y-3">
            <li>What did you call him?</li>
            <li>Did he ever talk about his running?</li>
            <li>What was his work on the railway?</li>
            <li>Where was he born, and when did he die?</li>
            <li>Who tells the best story about him?</li>
          </ul>
        </aside>
      </div>
      {memories.length > 0 && (
        <section id="remembered" className="mt-14 scroll-mt-4 border-t-[3px] border-ink pt-6" aria-labelledby="remembered-heading">
          <h2 id="remembered-heading" className="headline text-5xl sm:text-6xl">What people remember</h2>
          <Memories memories={memories} />
        </section>
      )}
      <section className="mt-14 border-t-[3px] border-ink pt-6">
        <h2 className="headline text-4xl">Never met him?</h2>
        <p className="mt-3">Send this page to someone who did.</p>
        <p className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
          <ShareLink path="/remember" label="Send this page" text="Did you know Saroop Singh, the runner? His family is collecting what people remember of him. One line is enough." />
        </p>
      </section>
    </main>
  );
}
