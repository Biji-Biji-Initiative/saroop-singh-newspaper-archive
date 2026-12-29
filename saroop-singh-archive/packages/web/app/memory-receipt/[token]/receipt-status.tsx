"use client";

import { useEffect, useState } from "react";
import { readableDate } from "@/components/clipping";
import { ShareLink } from "@/components/share-family";

const states: Record<string, { label: string; note: string }> = {
  submitted: { label: "Waiting to be read", note: "It arrived safely. Someone in the family will read it." },
  clarify: { label: "The family has a question", note: "They may get in touch, if you left a phone number or email." },
  corroborated: { label: "Read, and it fits what we know", note: "Whether to put it on the site is a separate decision." },
  approved: { label: "Read and accepted", note: "The family may use it in the archive, in the way you allowed." },
  published: { label: "It is on the site", note: "The family has put your words on the site, the way you chose." },
  private: { label: "Read and kept in the family", note: "It won't appear on the site." },
  rejected: { label: "Read, and not added", note: "The family decided not to use this one." },
  conflicting: { label: "Read, and it disagrees with something else", note: "Both accounts are kept, and nothing is published for now." },
  withdrawn: { label: "Taken back", note: "It won't be used." },
};

export function ReceiptStatus({ token }: { token: string }) {
  const [receipt, setReceipt] = useState<{ status: string; createdAt: string }>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetch(`/api/memories/${encodeURIComponent(token)}`, { cache: "no-store" })
      .then(response => {
        if (!response.ok) throw new Error("Receipt not found");
        return response.json();
      })
      .then(setReceipt)
      .catch(() => setFailed(true));
  }, [token]);

  if (failed) return <p className="mt-6 max-w-[36rem]" role="alert">We couldn&rsquo;t find it. Check that the whole link was copied, or try again in a minute.</p>;
  if (!receipt) return <p className="mt-6" role="status">Looking it up</p>;
  const current = states[receipt.status] || states.submitted;
  return (
    <>
      <div className="mt-6 max-w-[36rem] bg-sheet p-6" role="status">
        <p className="headline text-4xl"><span className="marked">{current.label}</span></p>
        <p className="mt-3">{current.note}</p>
        <p className="mt-3 text-base text-lead">Sent on {readableDate(receipt.createdAt.slice(0, 10))}.</p>
      </div>
      <p className="mt-6 max-w-[36rem] text-base text-lead">
        Anyone who has this link can see this page, but it never shows what you wrote or who you are.
      </p>
      <p className="mt-5">
        <ShareLink path={`/memory-receipt/${encodeURIComponent(token)}`} label="Keep this link" className="button button-marker" text="My memory of Saroop Singh, sent to his family. This link shows whether they have read it." />
      </p>
    </>
  );
}
