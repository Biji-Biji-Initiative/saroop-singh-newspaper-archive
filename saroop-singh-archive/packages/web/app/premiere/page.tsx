import { permanentRedirect } from "next/navigation";

/** The launch screen for the 2026 family evening. That evening is over. */
export default function PremierePage() {
  permanentRedirect("/");
}
