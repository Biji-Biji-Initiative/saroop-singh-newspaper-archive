"use client";

import { Pause, Play } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

/** A recorded voice with one large button. The film plays the same recording by itself when its scene comes. */
export function Voice({ src, from }: { src: string; from: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [at, setAt] = useState(0);
  const [length, setLength] = useState(0);

  useEffect(() => {
    const voice = audio.current;
    // The browser may have read how long it is before this page was listening, so it is asked again.
    if (voice?.readyState) voice.load();
    return () => voice?.pause();
  }, [src]);

  function press() {
    const voice = audio.current;
    if (!voice) return;
    if (!voice.paused) return voice.pause();
    if (voice.ended) voice.currentTime = 0;
    void voice.play().catch(() => setPlaying(false));
  }

  return (
    <div className="voice" data-playing={playing || undefined}>
      <button type="button" onClick={press} aria-label={playing ? "Pause" : `Hear ${from || "this memory"}`}>
        {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
      </button>
      {/* A recording made on the page doesn't always know how long it is. Then only the time that has passed is shown. */}
      <span className="voice-line" aria-hidden="true"><i style={{ width: length ? `${Math.min(100, (at / length) * 100)}%` : playing ? "100%" : 0 }} /></span>
      <span className="voice-time">{at || length ? clock(at || length) : "Listen"}</span>
      <audio
        ref={audio}
        src={src}
        preload="metadata"
        onPlay={event => {
          setPlaying(true);
          // One voice at a time.
          for (const other of document.querySelectorAll("audio")) if (other !== event.currentTarget) other.pause();
        }}
        onPause={() => setPlaying(false)}
        onEnded={() => { setPlaying(false); setAt(0); }}
        onTimeUpdate={event => setAt(event.currentTarget.currentTime)}
        onDurationChange={event => setLength(Number.isFinite(event.currentTarget.duration) ? event.currentTarget.duration : 0)}
      />
    </div>
  );
}

/**
 * Somebody's own words, or their own voice, over the newspaper's photograph of him. The film, the form
 * and the page where the family approves it all show this same scene, so nobody is surprised by it.
 */
export function FamilyWords({ words, from, relation, voice, picture, titleId, more }: {
  words: string;
  from: string;
  relation: string;
  voice: string | null;
  picture: { src: string; width: number; height: number };
  titleId?: string;
  /** Where the whole of it is, when the scene only has room for the beginning. */
  more?: string;
}) {
  return (
    <div className="stage">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="film-photograph" src={picture.src} width={picture.width} height={picture.height} alt="" loading="lazy" decoding="async" />
      <div className="film-words family-words">
        <p className="film-when">{voice ? "In their own voice" : "In their own words"}</p>
        <h2 id={titleId} className="sr-only">{from ? `${from} remembers` : "A memory"}</h2>
        {voice && <Voice key={voice} src={voice} from={from} />}
        {words && <blockquote data-long={words.length > 170 || undefined}>{words}</blockquote>}
        {more && words.length > 420 && <p><Link className="link" href={more}>Read all of it</Link></p>}
        <p className="family-from">{from || "Sent without a name"}{relation && <span>{relation}</span>}</p>
      </div>
    </div>
  );
}
