import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What happens to a memory, a photograph or a recording that you send to the family.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <main className="page pb-20 pt-6 sm:pt-10">
      <h1 className="headline text-6xl sm:text-8xl">What happens to what you send</h1>
      <div className="mt-6 max-w-[40rem] space-y-10">
        <section className="space-y-4">
          <p className="text-xl">It goes to the family, and only to the family. Nothing you send appears on this site by itself.</p>
          <p>
            We keep your words, your name, and anything else you choose to add: a photograph, a recording, how you know the
            family, a phone number or email. Your contact details are never shown on the site.
          </p>
          <p>
            The family gets an email saying that you sent something and what kind of thing it is. What you wrote isn&rsquo;t in
            that email.
          </p>
        </section>
        <section className="space-y-4">
          <h2 className="headline text-4xl sm:text-5xl">If the family wants to publish it</h2>
          <p>
            They can put your words on the site only if you chose that on the form, and your name goes with them only if you
            chose that too. They decide after reading, and they can take the words down again. We won&rsquo;t knowingly
            publish a private picture or voice of a living person without good reason or their permission.
          </p>
          <p>What you remember is kept as your account, with your name beside it for the family. It isn&rsquo;t treated as proven.</p>
        </section>
        <section className="space-y-4">
          <h2 className="headline text-4xl sm:text-5xl">Your private link</h2>
          <p>
            After sending, you get a link that shows whether your memory has been read. It shows nothing you wrote. Anyone who
            has the link can open it.
          </p>
        </section>
        <section className="space-y-4">
          <h2 className="headline text-4xl sm:text-5xl">What the site itself records</h2>
          <p>
            No advertising, no visitor counting and no cookies for visitors. To stop somebody flooding the form, we keep a
            scrambled code made from your internet address. The code changes every day, and the address itself is not kept.
          </p>
        </section>
        <section className="space-y-4">
          <h2 className="headline text-4xl sm:text-5xl">Changing your mind</h2>
          <p>
            To take something back, correct it or have a picture removed, <Link className="link" href="/remember">send a note
            with the same form</Link> and say which one it was. A person in the family reads every note.
          </p>
        </section>
        <p className="text-base text-lead">Last changed 29 December 2026.</p>
      </div>
    </main>
  );
}
