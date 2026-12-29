import type { Metadata } from "next";
import Link from "next/link";
import { ShareLink } from "@/components/share-family";
import { ReceiptStatus } from "./receipt-status";

export const metadata: Metadata = { title: "Your memory", robots: { index: false, follow: false } };

export default async function MemoryReceipt({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return (
    <main className="page py-10 sm:py-16">
      <h1 className="headline text-6xl sm:text-8xl">Your memory</h1>
      <ReceiptStatus token={token} />
      <p className="mt-6 max-w-[36rem] text-base text-lead">
        Anyone who has this link can see this page, but it never shows what you wrote or who you are.
      </p>
      <p className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
        <ShareLink path={`/memory-receipt/${encodeURIComponent(token)}`} label="Keep this link" className="button button-marker" text="My memory of Saroop Singh, sent to his family. This link shows whether they have read it." />
      </p>
      <p className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-3">
        <Link className="button" href="/remember">Add another</Link>
        <Link className="gothic inline-flex min-h-11 items-center text-2xl" href="/"><span className="link">His story</span></Link>
      </p>
    </main>
  );
}
