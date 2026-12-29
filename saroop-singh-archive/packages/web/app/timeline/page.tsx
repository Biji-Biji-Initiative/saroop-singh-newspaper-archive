import { permanentRedirect } from "next/navigation";

/** The front page tells his life in order. */
export default function TimelinePage() {
  permanentRedirect("/#life");
}
