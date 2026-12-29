import { permanentRedirect } from "next/navigation";

/** The family day guide asked for one thing: write down what you remember. */
export default function FamilyDayPage() {
  permanentRedirect("/remember");
}
