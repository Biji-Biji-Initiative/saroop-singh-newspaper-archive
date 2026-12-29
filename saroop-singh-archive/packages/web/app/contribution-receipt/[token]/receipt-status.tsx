"use client";

import { useEffect, useState } from "react";
import { readableDate } from "@/components/clipping";

type Receipt = {
  createdAt: string;
  receivedCount: number;
  duplicateCount: number;
  pendingReviewCount: number;
  status: "received" | "submitted" | "not-accepted" | "reviewed";
};

const states: Record<Receipt["status"], string> = {
  received: "We already had these",
  submitted: "Waiting to be looked at",
  "not-accepted": "Looked at, and not added",
  reviewed: "The family has looked at them",
};

export function ContributionReceiptStatus({ token }: { token: string }) {
  const [receipt, setReceipt] = useState<Receipt>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetch(`/api/contributions/${encodeURIComponent(token)}`, { cache: "no-store" })
      .then(response => {
        if (!response.ok) throw new Error("Receipt not found");
        return response.json();
      })
      .then(setReceipt)
      .catch(() => setFailed(true));
  }, [token]);

  if (failed) return <p className="mt-6 max-w-[36rem]" role="alert">We couldn&rsquo;t find them. Check that the whole link was copied, or try again in a minute.</p>;
  if (!receipt) return <p className="mt-6" role="status">Looking them up</p>;
  return (
    <div className="mt-6 max-w-[36rem] bg-sheet p-6" role="status">
      <p className="headline text-4xl"><span className="marked">{states[receipt.status] || states.submitted}</span></p>
      <p className="mt-3">
        {receipt.receivedCount} new, {receipt.duplicateCount} we already had, {receipt.pendingReviewCount} still to be looked at.
      </p>
      <p className="mt-3 text-base text-lead">Sent on {readableDate(receipt.createdAt.slice(0, 10))}.</p>
    </div>
  );
}
