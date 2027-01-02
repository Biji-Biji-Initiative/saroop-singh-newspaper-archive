import { requireArchiveAdmin } from "@/lib/archive-auth";
import { portrait } from "@/data/knowledge/chapters";
import { MemoryReview } from "./review";

export const metadata = { title: "Memories people sent", robots: { index: false, follow: false } };
export default async function MemoryReviewPage() { await requireArchiveAdmin("/studio/memories"); return <MemoryReview portrait={{ src: portrait.src, width: portrait.width, height: portrait.height }} />; }
