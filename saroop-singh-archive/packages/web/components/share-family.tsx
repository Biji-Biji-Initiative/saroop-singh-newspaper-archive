"use client";

import { useEffect, useState } from "react";
import { absoluteSiteUrl } from "@/lib/site";

/** Opens WhatsApp with the words and the link already in the message. The person chooses who gets it. */
export function WhatsAppLink({ path, text, label, className = "button" }: { path: string; text: string; label: string; className?: string }) {
  return (
    <a className={className} href={`https://wa.me/?text=${encodeURIComponent(`${text} ${absoluteSiteUrl(path)}`)}`} target="_blank" rel="noreferrer">
      {label}
    </a>
  );
}

/** Opens the phone's own share sheet. Where there isn't one, it copies the link instead. */
export function ShareLink({ path, text, label, className = "button" }: { path: string; text: string; label: string; className?: string }) {
  const [note, setNote] = useState("");

  useEffect(() => {
    // A link that has to be copied by hand stays there.
    if (!note.startsWith("Link copied")) return;
    const gone = window.setTimeout(() => setNote(""), 8000);
    return () => window.clearTimeout(gone);
  }, [note]);

  async function share() {
    const url = new URL(path, window.location.origin).toString();
    if (navigator.share) {
      try {
        await navigator.share({ title: "Saroop Singh", text, url });
        return;
      } catch (error) {
        // Closing the share sheet is not a failure.
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setNote("Link copied. Paste it into a message.");
    } catch {
      setNote(`Copy this link: ${url}`);
    }
  }

  return (
    <>
      <button type="button" className={className} onClick={share}>{label}</button>
      <span role="status" className={note ? "toast" : "sr-only"}>{note}</span>
    </>
  );
}
