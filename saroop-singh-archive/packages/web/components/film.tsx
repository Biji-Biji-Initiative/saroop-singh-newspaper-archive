"use client";

import { Maximize2, Minimize2, Pause, Play } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

export type Chapter = { id: string; label: string };

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const smooth = (value: number) => value * value * (3 - 2 * value);

/** Flies over a newspaper page: first the whole of it, then close to where his name stands, clear of the words. */
function fly(stage: HTMLElement, page: HTMLElement, covered: number, t: number) {
  // The part of the scan that is newspaper; the camera never leaves it.
  const [x0, y0, x1, y1] = (page.dataset.paper || "").split(",").map(Number);
  const width = x1 - x0;
  const height = y1 - y0;
  const [left, top, right, bottom] = (page.dataset.name || "").split(",").map(Number);
  const W = stage.clientWidth;
  const H = stage.clientHeight;
  const wide = W >= 900;
  // On a wide screen the words stand on the left and the page on the right.
  const pane = wide ? { x: W * 0.42, w: W * 0.58 } : { x: 0, w: W };
  const middle = wide ? H * 0.48 : H * 0.47;
  const target = wide ? H * 0.46 : Math.max(H * 0.12, (H - covered) * 0.56);
  const whole = Math.min((pane.w * (wide ? 0.86 : 0.94)) / width, (H * (wide ? 0.9 : 0.86)) / height);
  const close = Math.max(whole * 1.25, (pane.w * 0.96) / Math.min(width, wide ? 380 : 300));
  const e = smooth(clamp(t / 0.62));
  const size = whole * (close / whole) ** e;
  const name = { x: (left + right) / 2, y: (top + bottom) / 2 };
  const from = { x: pane.x + pane.w / 2 + (name.x - (x0 + x1) / 2) * whole, y: middle + (name.y - (y0 + y1) / 2) * whole };
  let to = pane.x + pane.w / 2;
  // The paper keeps the pane covered: no black beside a name that stands near its edge.
  if (width * close > pane.w) to = Math.min(pane.x + (name.x - x0) * close, Math.max(pane.x + pane.w - (x1 - name.x) * close, to));
  const x = from.x + (to - from.x) * e - name.x * size;
  const y = from.y + (target - from.y) * e - name.y * size;
  page.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${((1 - e) * -1.6).toFixed(2)}deg) scale(${size.toFixed(4)})`;
}

/**
 * The story as a film. Each scene holds still on the screen while its part of the page goes by, and
 * `--t` says how far it is, from 0 to 1. The reader turns the reel by scrolling, or presses play.
 * Without scripts, or with less movement asked for, every scene stands finished.
 */
export function Film({ chapters, children }: { chapters: Chapter[]; children: ReactNode }) {
  const reel = useRef<HTMLElement>(null);
  const [here, setHere] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [full, setFull] = useState(false);

  const scenes = useCallback(() => [...(reel.current?.querySelectorAll<HTMLElement>("[data-scene]") || [])], []);

  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let places: { scene: HTMLElement; stage: HTMLElement; page: HTMLElement | null; covered: number; top: number; run: number; tall: number }[] = [];
    const draw = () => {
      frame = 0;
      const y = window.scrollY;
      const screen = window.innerHeight;
      let now = 0;
      places.forEach((place, index) => {
        if (place.top <= y + screen * 0.5) now = index;
        if (y + screen * 1.1 < place.top || y > place.top + place.tall + screen * 0.1) return;
        const t = still.matches ? 1 : place.run > 8 ? clamp((y - place.top) / place.run) : clamp((y + screen - place.top) / screen);
        place.scene.style.setProperty("--t", t.toFixed(4));
        if (place.page) fly(place.stage, place.page, place.covered, t);
      });
      setHere(now);
    };
    const ask = () => { frame ||= requestAnimationFrame(draw); };
    const measure = () => {
      places = scenes().map(scene => {
        const stage = scene.querySelector<HTMLElement>(".stage") || scene;
        const box = scene.getBoundingClientRect();
        // The words begin below the fade at their top.
        const words = scene.querySelector<HTMLElement>(".film-words");
        const covered = words ? words.clientHeight - parseFloat(getComputedStyle(words).paddingTop) * 0.6 : 0;
        return { scene, stage, covered, page: scene.querySelector<HTMLElement>("[data-name]"), top: box.top + window.scrollY, tall: box.height, run: stage === scene ? 0 : box.height - stage.clientHeight };
      });
      ask();
    };
    measure();
    const sizes = new ResizeObserver(measure);
    if (reel.current) sizes.observe(reel.current);
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", measure);
    };
  }, [scenes]);

  useEffect(() => {
    if (!playing) return;
    const page = document.documentElement;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let over = false;
    let frame = 0;
    let awake: WakeLockSentinel | undefined;
    page.classList.add("film-playing");
    // The phone stays awake while the film plays. One that won't simply dims as usual.
    navigator.wakeLock?.request("screen").then(lock => { if (over) void lock.release(); else awake = lock; }, () => {});
    const travel = (to: number, seconds: number, ease: (part: number) => number) => new Promise<void>(done => {
      const from = window.scrollY;
      let begun = 0;
      const step = (now: number) => {
        if (over) return done();
        begun ||= now;
        const part = clamp((now - begun) / (seconds * 1000));
        window.scrollTo({ top: from + (to - from) * ease(part), behavior: "instant" });
        if (part < 1) frame = requestAnimationFrame(step);
        else done();
      };
      frame = requestAnimationFrame(step);
    });
    const wait = (seconds: number) => new Promise<void>(done => window.setTimeout(done, seconds * 1000));
    const show = async () => {
      const list = scenes();
      let from = Math.max(0, list.findLastIndex(scene => scene.offsetTop <= window.scrollY + 4));
      // Play in the last scene begins again.
      if (from === list.length - 1) {
        window.scrollTo({ top: 0, behavior: "instant" });
        from = 0;
      }
      for (let index = from; index < list.length && !over; index++) {
        const scene = list[index];
        const top = scene.getBoundingClientRect().top + window.scrollY;
        if (window.scrollY < top - 2) await travel(top, still ? 0.01 : 1.3, smooth);
        if (over) break;
        const seconds = Number(scene.dataset.seconds) || 7;
        scene.querySelector<HTMLButtonElement>("[data-run]:not([data-running])")?.click();
        const end = Math.min(top + scene.offsetHeight - window.innerHeight, page.scrollHeight - window.innerHeight);
        const left = end > top ? (end - window.scrollY) / (end - top) : 0;
        // In a clipping's scene the camera arrives early, and the rest of the time is for reading.
        const pace = scene.querySelector(".stage") ? (part: number) => (part < 0.4 ? part * 1.6 : 0.64 + (part - 0.4) * 0.6) : (part: number) => part;
        if (end > window.scrollY + 8 && !still) await travel(end, Math.max(1, seconds * left), left > 0.9 ? pace : part => part);
        else await wait(seconds);
      }
      if (!over) setPlaying(false);
    };
    void show();
    // A hand on the page takes over from the film.
    const stop = (event: Event) => {
      if (event.target instanceof Element && event.target.closest(".film-bar")) return;
      setPlaying(false);
    };
    window.addEventListener("wheel", stop, { passive: true });
    window.addEventListener("touchstart", stop, { passive: true });
    window.addEventListener("keydown", stop);
    return () => {
      over = true;
      cancelAnimationFrame(frame);
      void awake?.release();
      page.classList.remove("film-playing");
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchstart", stop);
      window.removeEventListener("keydown", stop);
    };
  }, [playing, scenes]);

  useEffect(() => {
    const changed = () => setFull(Boolean(document.fullscreenElement));
    const begin = (event: MouseEvent) => {
      if (!(event.target instanceof Element) || !event.target.closest("[data-play]")) return;
      event.preventDefault();
      setPlaying(true);
    };
    const page = reel.current;
    // The big-screen page opens the film already running.
    const opened = window.location.hash === "#play" ? window.setTimeout(() => setPlaying(true), 600) : 0;
    document.addEventListener("fullscreenchange", changed);
    page?.addEventListener("click", begin);
    return () => {
      window.clearTimeout(opened);
      document.removeEventListener("fullscreenchange", changed);
      page?.removeEventListener("click", begin);
    };
  }, []);

  return (
    <main ref={reel} className="film premiere">
      {children}
      <div className="film-bar" role="group" aria-label="The film">
        <button type="button" onClick={() => setPlaying(value => !value)} aria-label={playing ? "Pause" : "Play"}>
          {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
        </button>
        <p aria-live="off">{chapters[here]?.label}</p>
        <ol>
          {chapters.map((chapter, index) => (
            <li key={chapter.id}>
              <a href={`#${chapter.id}`} aria-label={chapter.label} aria-current={index === here ? "step" : undefined} data-gone={index <= here ? "" : undefined} onClick={() => setPlaying(false)} />
            </li>
          ))}
        </ol>
        <button
          type="button"
          className="film-full"
          aria-label={full ? "Leave full screen" : "Full screen"}
          onClick={() => (full ? document.exitFullscreen?.() : document.documentElement.requestFullscreen?.())}
        >
          {full ? <Minimize2 aria-hidden="true" /> : <Maximize2 aria-hidden="true" />}
        </button>
      </div>
    </main>
  );
}
