import { permanentRedirect } from "next/navigation";

/** One form takes words, voices and photographs now. */
export default function ContributePage() {
  permanentRedirect("/remember");
}
