import { permanentRedirect } from "next/navigation";

/** The archive is about one man. Everyone else named with him is found by searching the clippings. */
export default function PeoplePage() {
  permanentRedirect("/articles");
}
