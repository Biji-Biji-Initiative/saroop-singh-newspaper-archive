import { permanentRedirect } from "next/navigation";

/** The story is the film on the front page. */
export default function StoryPage() {
  permanentRedirect("/");
}
