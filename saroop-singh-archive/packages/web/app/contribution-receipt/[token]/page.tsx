import type { Metadata } from "next";
import Link from "next/link";
import { ContributionReceiptStatus } from "./receipt-status";

export const metadata: Metadata = { title: "Your photographs", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function ContributionReceipt({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return (
    <main className="page py-10 sm:py-16">
      <h1 className="headline text-6xl sm:text-8xl">Your photographs</h1>
      <ContributionReceiptStatus token={token} />
      <p className="mt-6 max-w-[36rem] text-base text-lead">
        Anyone who has this link can see this page, but it never shows the photographs or who you are.
      </p>
      <p className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-3">
        <Link className="button" href="/remember">Add a memory</Link>
        <Link className="gothic inline-flex min-h-11 items-center text-2xl" href="/"><span className="link">His story</span></Link>
      </p>
    </main>
  );
}
