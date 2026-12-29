import { permanentRedirect } from "next/navigation";

/** The unanswered questions are on the front page; the unnamed photographs are in the gallery. */
export default function MysteriesPage() {
  permanentRedirect("/gallery");
}
