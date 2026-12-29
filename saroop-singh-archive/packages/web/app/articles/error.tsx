"use client";

import Link from "next/link";

export default function ArticlesError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="page py-16 sm:py-24">
      <h1 className="headline text-7xl sm:text-9xl">That didn&rsquo;t load</h1>
      <p className="mt-4 max-w-[34rem]">Something went wrong on our side. Try once more. The rest of the site should still work.</p>
      <p className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-3">
        <button type="button" className="button button-marker" onClick={reset}>Try again</button>
        <Link className="gothic inline-flex min-h-11 items-center text-2xl" href="/"><span className="link">His story</span></Link>
      </p>
    </main>
  );
}
