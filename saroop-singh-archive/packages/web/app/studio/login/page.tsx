import Link from "next/link";
import { redirect } from "next/navigation";
import {
  archiveAuthConfigured,
  getArchiveUser,
  safeRelativeReturnPath,
} from "@/lib/archive-auth";

export const metadata = {
  title: "Family sign-in",
  robots: { index: false, follow: false },
};

type LoginPageProps = {
  searchParams: Promise<{
    return_to?: string;
    error?: string;
  }>;
};

const messages: Record<string, string> = {
  invalid: "That email and passphrase don't match. Check both and try again.",
  origin: "That didn't come from this page. Please sign in here.",
  configuration: "Sign-in isn't set up on this copy of the site.",
  rate: "Too many tries. Wait fifteen minutes, then try again.",
};

export default async function ArchiveLoginPage({
  searchParams,
}: LoginPageProps) {
  const query = await searchParams;
  const returnTo = safeRelativeReturnPath(query.return_to || "/studio");
  const user = await getArchiveUser();
  if (user) redirect(returnTo);

  const configured = archiveAuthConfigured();
  const error = query.error
    ? messages[query.error] || "That didn't work. Please try again."
    : null;

  return (
    <main className="page pb-20 pt-6 sm:pt-10">
      <div className="min-[900px]:grid min-[900px]:grid-cols-2 min-[900px]:items-start min-[900px]:gap-16">
      <div>
        <h1 className="headline text-6xl sm:text-8xl">Family sign-in</h1>
        <p className="mt-4 max-w-[36rem]">
          This is where the family reads the memories people send and looks after the photographs. Visitors don&rsquo;t need it:
          everything we publish is already on the site.
        </p>
      </div>

      <form action="/api/studio/session" method="post" className="mt-8 space-y-7 min-[900px]:mt-3">
        {error && <p className="border-l-[6px] border-ink bg-marker p-4" role="alert">{error}</p>}
        <input type="hidden" name="returnTo" value={returnTo} />
        <div>
          <label className="gothic block text-2xl" htmlFor="email">Email</label>
          <input id="email" name="email" type="email" autoComplete="username" required disabled={!configured} className="field mt-1" />
        </div>
        <div>
          <label className="gothic block text-2xl" htmlFor="password">Passphrase</label>
          <input id="password" name="password" type="password" autoComplete="current-password" required disabled={!configured} className="field mt-1" />
        </div>
        <p className="flex flex-wrap items-center gap-x-7 gap-y-3">
          <button type="submit" disabled={!configured} className="button">Sign in</button>
          <Link href="/" className="gothic inline-flex min-h-11 items-center text-2xl"><span className="link">Back to his story</span></Link>
        </p>
      </form>
      </div>
    </main>
  );
}
