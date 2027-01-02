import type { Metadata } from "next";
import { ContributionForm } from "./contribution-form";

export const metadata: Metadata = {
  title: "Send photographs",
  description: "Send the family of Saroop Singh up to twelve photographs at once. Nothing is published until they have looked at them.",
  alternates: { canonical: "/contribute" },
};

export default function ContributePage() {
  return (
    <main>
      <header className="opening">
        <div className="page">
          <h1 className="grand">Help us return names and stories to the photographs.</h1>
          <p className="premiere-lead">Up to twelve at once, with no account. A picture of a picture, taken with your phone, is fine.</p>
        </div>
      </header>
      <div className="page pb-20 pt-8 sm:pt-12">
        <ContributionForm />
      </div>
    </main>
  );
}
