import { permanentRedirect } from "next/navigation";

/** How the archive works is part of the About page. */
export default function MethodologyPage() {
  permanentRedirect("/about");
}
