import type { Metadata } from "next";
import Link from "next/link";
import { Part } from "@/components/part";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What happens to a memory, a photograph or a recording that you send to the family.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <main className="page pb-20 pt-6 sm:pt-10">
      <h1 className="headline text-6xl sm:text-8xl">What happens to what you send</h1>
      <p className="mt-6 max-w-[46rem] text-xl">It goes to the family, and only to the family. Nothing you send appears on this site by itself.</p>
      <div className="mt-12 space-y-12">
        <Part id="kept" title="What we keep">
          <p>
            We keep your words, your name, and anything else you choose to add: a photograph, a recording, how you know the
            family, a phone number or email. Your contact details are never shown on the site.
          </p>
          <p>
            The family gets an email saying that you sent something and what kind of thing it is. What you wrote isn&rsquo;t in
            that email.
          </p>
          <p>
            If you leave the form half finished, your words wait in that tab of your own browser until you send them or close
            it. We don&rsquo;t get them.
          </p>
        </Part>
        <Part id="publish" title="If the family wants to publish it">
          <p>
            They can put your words or your recording on the site only if you chose that on the form, and your name, or how you
            knew him, goes with it only if you chose that too. They decide after reading or hearing it, and they can take it down
            again. We won&rsquo;t knowingly
            publish a private picture or voice of a living person without good reason or their permission.
          </p>
          <p>What you remember is kept as your account, with your name beside it for the family. It isn&rsquo;t treated as proven.</p>
        </Part>
        <Part id="ai" title="Photographs and AI">
          <p>
            A photograph you send is not given to any AI service unless you tick that box when you{" "}
            <Link className="link" href="/contribute">send photographs</Link>. Then the family may send a copy of it, and the notes
            you wrote with it, to OpenAI to have a version made. The photograph itself stays as it is. Photographs with children in
            them are not sent, whatever was ticked.
          </p>
        </Part>
        <Part id="link" title="Your private link">
          <p>
            After sending, you get a link that shows whether your memory has been read. It shows nothing you wrote. Anyone who
            has the link can open it.
          </p>
        </Part>
        <Part id="records" title="What the site itself records">
          <p>
            No advertising, no visitor counting and no cookies for visitors. To stop somebody flooding the form, we keep a
            scrambled code made from your internet address. The code changes every day, and the address itself is not kept.
          </p>
        </Part>
        <Part id="mind" title="Changing your mind">
          <p>
            To take something back, correct it or have a picture removed, <Link className="link" href="/remember">send a note
            with the same form</Link> and say which one it was. A person in the family reads every note.
          </p>
        </Part>
        <p className="text-base text-lead">Last changed 2 January 2027.</p>
      </div>
    </main>
  );
}
