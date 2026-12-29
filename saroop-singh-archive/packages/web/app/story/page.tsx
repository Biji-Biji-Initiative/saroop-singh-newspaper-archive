import { permanentRedirect } from "next/navigation";

/** The story is the front page now. */
export default function StoryPage() {
  permanentRedirect("/#life");
}
