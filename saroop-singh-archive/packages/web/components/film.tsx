"use client";

import { Maximize2, Minimize2, Pause, Play } from "lucide-react";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type MouseEvent as Tap, type ReactNode } from "react";

export type Chapter = { id: string; label: string };

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const smooth = (value: number) => value * value * (3 - 2 * value);

/** A scene that stands still is finished halfway through its stay, so the second half is for reading. */
const REST = 0.5;

/** Moves in on a newspaper cutting: first the whole of it, then his name, with the full column still on the screen. */
function fly(stage: HTMLElement, page: HTMLElement, covered: number, t: number, slow: number) {
  // The part of the scan that is newspaper; the camera never leaves it.
  const [x0, y0, x1, y1] = (page.dataset.paper || "").split(",").map(Number);
  const width = x1 - x0;
  const height = y1 - y0;
  const [, top, , bottom] = (page.dataset.passage || page.dataset.name || "").split(",").map(Number);
  const W = stage.clientWidth;
  const H = stage.clientHeight;
  const wide = W >= 900;
  // Where the camera ends: on all of the cutting, or on one column of a whole page.
  const [c0, d0, c1, d1] = (page.dataset.closer || page.dataset.paper || "").split(",").map(Number);
  // On a wide screen the words stand on the left and the page on the right; on a phone the words stand below it.
  const pane = wide ? { x: W * 0.43, w: W * 0.57, top: H * 0.06, bottom: H * 0.92 } : { x: 0, w: W, top: H * 0.09, bottom: H - covered };
  const whole = Math.min((pane.w * 0.94) / width, (H * (wide ? 0.86 : 0.8)) / height);
  const close = Math.max(whole, Math.min((pane.w * 0.94) / (c1 - c0), 2.3));
  const e = smooth(clamp(t / 0.62));
  const size = whole * 0.84 * (close / (whole * 0.84)) ** e;
  const middle = (pane.top + pane.bottom) / 2;
  const edge = (pane.bottom - pane.top) * 0.16;
  const end = page.dataset.passage
    // The lines about him stand in the middle. What else is on the paper is dark by then.
    // The paper still fills most of the space, so no clipping hangs in the dark.
    ? (d1 - d0) * close <= pane.bottom - pane.top
      ? middle - ((top + bottom) / 2) * close
      : Math.min(pane.top + edge - d0 * close, Math.max(pane.bottom - edge - d1 * close, middle - ((top + bottom) / 2) * close))
    : (d1 - d0) * close <= pane.bottom - pane.top
    ? middle - ((d0 + d1) / 2) * close
    // His name in the middle, and no gap above the first line or below the last one.
    : Math.min(pane.top - d0 * close, Math.max(pane.bottom - d1 * close, middle - ((top + bottom) / 2) * close));
  const begin = H * 0.47 - ((y0 + y1) / 2) * size;
  const across = (x0 + x1) / 2 + ((c0 + c1) / 2 - (x0 + x1) / 2) * e;
  // While it is being read the camera still comes closer, very slowly, towards the middle of what it shows.
  const nearer = 1 + slow * 0.04;
  const x = pane.x + pane.w / 2 - across * size * nearer;
  const y = middle + (begin + (end - begin) * e - middle) * nearer;
  page.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${((1 - e) * -1.2).toFixed(2)}deg) scale(${(size * nearer).toFixed(5)})`;
}

const pause = (seconds: number) => new Promise<void>(done => window.setTimeout(done, seconds * 1000));

/** The next picture is loaded and unpacked before the cut to it. */
function ready(scene?: HTMLElement) {
  const pictures = [...(scene?.querySelectorAll<HTMLImageElement>(".film-page img, img.film-photograph, img.film-face") || [])];
  return Promise.all(pictures.map(picture => {
    picture.loading = "eager";
    return picture.decode().catch(() => undefined);
  }));
}

/** Where the page stands when a scene is finished, with all its words on the screen. */
function restOf(scene: HTMLElement) {
  const top = scene.getBoundingClientRect().top + window.scrollY;
  const stage = scene.querySelector<HTMLElement>(".stage");
  return stage && !("hold" in scene.dataset) ? top + (scene.offsetHeight - stage.clientHeight) * REST : top;
}

const noChange = () => () => {};

/** Playing, some scenes show less and so are shorter. The one on the screen stays where it is all the same. */
function holding(scene: HTMLElement | undefined, change: () => void) {
  const before = scene?.getBoundingClientRect().top || 0;
  change();
  const moved = (scene?.getBoundingClientRect().top || 0) - before;
  if (Math.abs(moved) > 1) window.scrollBy({ top: moved, behavior: "instant" });
}

/**
 * The story as a film. `--t` says how far a scene is, from 0 to 1. The reader turns the reel by
 * scrolling, and each scene is readable by the time it fills the screen; or the film plays, and then
 * time turns it while the page already stands where the scene will rest. So a film that is paused, or
 * a chapter that is tapped, always shows a finished picture with its words.
 * Without scripts, or with less movement asked for, every scene stands finished.
 */
export function Film({ chapters, children }: { chapters: Chapter[]; children: ReactNode }) {
  const reel = useRef<HTMLElement>(null);
  const dark = useRef<HTMLDivElement>(null);
  const drive = useRef<{ scene: HTMLElement; t: number; held?: number } | null>(null);
  const redraw = useRef(() => {});
  const remeasure = useRef(() => {});
  /** How far each scene has drifted while it was read. A paused film stays where it is; out of sight, a scene starts afresh. */
  const drifted = useRef(new Map<HTMLElement, number>());
  /** The chapter a tap or a key asked for, until the film stands there. */
  const heading = useRef<number | null>(null);
  const hop = useRef(0);
  /** The film jumped there by itself, so the menu has no reason to come back. */
  const jumped = useRef(false);
  /** The chapter that was picked and not yet left: Play shows it from its beginning. */
  const picked = useRef<number | null>(null);
  const [here, setHere] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [take, setTake] = useState(0);
  /** Somebody stopped it before the end, so the bar offers to carry on. */
  const [begun, setBegun] = useState(false);
  const [full, setFull] = useState(false);
  // An iPhone can't give a page the whole screen, so it gets no button for it.
  const canFill = useSyncExternalStore(noChange, () => document.fullscreenEnabled === true, () => false);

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
        if (y + screen * 1.1 < place.top || y > place.top + place.tall + screen * 0.1) {
          drifted.current.delete(place.scene);
          place.scene.style.removeProperty("--from");
          return;
        }
        // By hand, a scene begins while it is still coming up, and its words are there when it arrives.
        // On a wide screen his face stands still while the page turns to it, so there the scene begins on arrival.
        const lead = "match" in place.scene.dataset && window.innerWidth >= 900 ? 0 : Math.min(place.top, screen * 0.45);
        const t = still.matches
          ? 1
          : drive.current?.scene === place.scene
            ? drive.current.t
            : place.run > 8
              ? clamp((y - place.top + lead) / (lead + place.run * REST))
              : clamp((y + screen - place.top) / screen);
        place.scene.style.setProperty("--t", t.toFixed(4));
        const slow = drifted.current.get(place.scene) || 0;
        place.scene.style.setProperty("--slow", slow.toFixed(4));
        if (place.page) fly(place.stage, place.page, place.covered, t, slow);
      });
      setHere(now);
    };
    const ask = () => { frame ||= requestAnimationFrame(draw); };
    // The menu leaves on the way down, and comes back at the top or on the way up.
    let last = window.scrollY;
    const turned = () => {
      const y = window.scrollY;
      // Over the story itself the menu needs a ground to stand on.
      document.documentElement.classList.toggle("film-moved", y > 40);
      if (y < 40) document.documentElement.classList.remove("film-away");
      else if (Math.abs(y - last) > 6) document.documentElement.classList.toggle("film-away", jumped.current || y > last);
      jumped.current = false;
      if (Math.abs(y - last) > 6 || y < 40) last = y;
      // A picture that was stopped halfway is let go once the reader moves on.
      if (drive.current?.held !== undefined && Math.abs(y - drive.current.held) > 6) drive.current = null;
      if (picked.current !== null && Math.abs(y - restOf(scenes()[picked.current])) > 6) picked.current = null;
      ask();
    };
    const measure = () => {
      places = scenes().map(scene => {
        const stage = scene.querySelector<HTMLElement>(".stage") || scene;
        const box = scene.getBoundingClientRect();
        // The words begin below the fade at their top.
        const words = scene.querySelector<HTMLElement>(".film-words");
        const covered = words ? words.clientHeight - parseFloat(getComputedStyle(words).paddingTop) * 0.3 : 0;
        return { scene, stage, covered, page: scene.querySelector<HTMLElement>("[data-name]"), top: box.top + window.scrollY, tall: box.height, run: stage === scene ? 0 : box.height - stage.clientHeight };
      });
      ask();
    };
    redraw.current = draw;
    remeasure.current = measure;
    measure();
    const sizes = new ResizeObserver(measure);
    if (reel.current) sizes.observe(reel.current);
    window.addEventListener("scroll", turned, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      window.removeEventListener("scroll", turned);
      document.documentElement.classList.remove("film-away", "film-moved");
      window.removeEventListener("resize", measure);
    };
  }, [scenes]);

  useEffect(() => {
    if (!playing) return;
    const page = document.documentElement;
    const curtain = dark.current;
    const voices = reel.current?.querySelectorAll("audio") || [];
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let over = false;
    let frame = 0;
    let awake: WakeLockSentinel | undefined;
    hop.current++;
    const inSight = () => scenes().findLast(scene => scene.getBoundingClientRect().top <= window.innerHeight * 0.5);
    holding(inSight(), () => page.classList.add("film-playing"));
    // Playing, a scene has fewer words, so the camera has more room.
    remeasure.current();
    // The phone stays awake while the film plays. One that won't simply dims as usual.
    navigator.wakeLock?.request("screen").then(lock => { if (over) void lock.release(); else awake = lock; }, () => {});
    const during = (seconds: number, draw: (part: number) => void) => new Promise<void>(done => {
      let begun = 0;
      const step = (now: number) => {
        if (over) return done();
        begun ||= now;
        const part = clamp((now - begun) / (seconds * 1000));
        draw(part);
        if (part < 1) frame = requestAnimationFrame(step);
        else done();
      };
      frame = requestAnimationFrame(step);
    });
    const travel = (to: number, seconds: number, ease = smooth) => {
      const from = window.scrollY;
      return during(still ? 0.01 : seconds, part => window.scrollTo({ top: from + (to - from) * ease(part), behavior: "instant" }));
    };
    /** From scene to scene the film cuts through black, so nobody sees two halves of two pictures. From his face to his face it cuts straight. */
    const cut = async (scene: HTMLElement) => {
      const before = reel.current?.querySelector(".film-opening .film-face");
      // Only from the opening: there the same picture goes on, at the size it has reached.
      const straight = "match" in scene.dataset && Boolean(before) && window.scrollY < 40;
      if (straight && before) scene.style.setProperty("--from", getComputedStyle(before).scale);
      else curtain?.setAttribute("data-closed", "");
      await Promise.all([pause(straight ? 0 : 0.24), Promise.race([ready(scene), pause(2)])]);
      if (over) return;
      heading.current = null;
      drifted.current.delete(scene);
      // The words of a clipping are already on their way when the curtain opens.
      drive.current = scene.querySelector(".stage") && !("hold" in scene.dataset) ? { scene, t: 0.14 } : null;
      jumped.current = true;
      window.scrollTo({ top: restOf(scene), behavior: "instant" });
      redraw.current();
      await pause(0.05);
      curtain?.removeAttribute("data-closed");
    };
    /** The time a finished scene is given for reading. The camera never quite stands still. */
    const stay = (scene: HTMLElement, seconds: number) => still ? pause(seconds) : during(seconds, part => {
      drifted.current.set(scene, smooth(part));
      redraw.current();
    });
    /** A voice is heard to its end. Where the browser doesn't let the film start it, its button waits there for a while. */
    const hear = async (voice: HTMLAudioElement, seconds: number) => {
      if (voice.ended) voice.currentTime = 0;
      try {
        await voice.play();
      } catch {
        return pause(seconds);
      }
      while (!over && !voice.paused && !voice.ended) await pause(0.15);
      // Somebody pressed pause on the voice itself, so the film waits too.
      if (!over && !voice.ended) setPlaying(false);
      await pause(1.2);
    };
    const show = async () => {
      const list = scenes();
      const asked = heading.current ?? picked.current;
      picked.current = null;
      let from = asked ?? Math.max(0, list.findLastIndex(scene => scene.offsetTop <= window.scrollY + 4));
      // Play in the last scene begins again.
      if (asked === null && from === list.length - 1) {
        window.scrollTo({ top: 0, behavior: "instant" });
        from = 0;
      }
      for (let index = from; index < list.length && !over; index++) {
        const scene = list[index];
        const arrived = index > from || asked !== null;
        if (arrived) await cut(scene);
        if (over) break;
        void ready(list[index + 1]);
        const seconds = Number(scene.dataset.seconds) || 7;
        const end = Math.min(scene.getBoundingClientRect().top + window.scrollY + scene.offsetHeight - window.innerHeight, page.scrollHeight - window.innerHeight);
        const race = scene.querySelector<HTMLButtonElement>("[data-run]");
        // Carried on after the finish, the film doesn't run the race again.
        if (race?.hasAttribute("data-finished") && !arrived) continue;
        if (race) {
          // The race is watched to its end, and only then does the page move on to what it means.
          if (!race.hasAttribute("data-running")) race.click();
          await pause(0.4);
          while (!over && race.hasAttribute("data-running")) await pause(0.15);
          if (!over) await pause(1.2);
          if (!over && end > window.scrollY + 8) await travel(end, 1.2);
          if (!over) await pause(2);
        } else if ("hold" in scene.dataset) {
          await stay(scene, seconds);
        } else if (scene.querySelector(".stage")) {
          const flight = Number(scene.dataset.flight) || 3.2;
          const voice = scene.querySelector("audio");
          const heard = voice ? hear(voice, seconds) : undefined;
          // Stopped halfway and carried on: the rest of the picture still comes.
          const halfway = !arrived && drive.current?.scene === scene ? drive.current.t : 0;
          if (!arrived && !halfway) {
            if (restOf(scene) > window.scrollY + 8) await travel(restOf(scene), 0.8);
            if (!over) await (heard || pause(1.5));
            continue;
          }
          const reeling = drive.current;
          if (reeling && !still) {
            const start = halfway || 0.14;
            reeling.held = undefined;
            await during(flight * (1 - start) / 0.86, part => {
              reeling.t = start + (1 - start) * part;
              redraw.current();
            });
          }
          if (over) break;
          drive.current = null;
          const reading = stay(scene, Math.max(1.5, (Number.isFinite(voice?.duration) ? voice!.duration : seconds) - flight));
          await (heard || reading);
        } else if (end > window.scrollY + 8) {
          // A scene taller than the screen: its title first, then the rest of it goes by.
          await pause(1.8);
          if (!over) await travel(end, Math.max(2, seconds - 3), part => part);
          if (!over) await pause(1.2);
        } else {
          await pause(seconds);
        }
      }
      if (over) return;
      setBegun(false);
      setPlaying(false);
    };
    void show();
    // A hand on the page takes over from the film.
    const controls = (event: Event) => event.target instanceof Element && Boolean(event.target.closest(".film-bar, .voice"));
    const stop = (event: Event) => { if (!controls(event)) setPlaying(false); };
    // A finger that slides takes over. One that only touches pauses, but never in the race: nobody means to miss the finish.
    let finger: Touch | undefined;
    const touched = (event: TouchEvent) => { finger = controls(event) ? undefined : event.touches[0]; };
    const slid = (event: TouchEvent) => {
      const now = event.touches[0];
      if (!finger || Math.hypot(now.clientX - finger.clientX, now.clientY - finger.clientY) < 10) return;
      finger = undefined;
      setPlaying(false);
    };
    const lifted = (event: TouchEvent) => {
      if (finger && event.type === "touchend" && !reel.current?.querySelector("[data-run][data-running]")) setPlaying(false);
      finger = undefined;
    };
    window.addEventListener("wheel", stop, { passive: true });
    window.addEventListener("touchstart", touched, { passive: true });
    window.addEventListener("touchmove", slid, { passive: true });
    window.addEventListener("touchend", lifted, { passive: true });
    window.addEventListener("touchcancel", lifted, { passive: true });
    // While it plays, a mouse at rest presses nothing. Moved, it brings back the menu and the links.
    let rest = 0;
    const moved = (event: MouseEvent) => {
      if (Math.abs(event.movementX) + Math.abs(event.movementY) < 2) return;
      page.classList.add("film-hand");
      window.clearTimeout(rest);
      rest = window.setTimeout(() => page.classList.remove("film-hand"), 2500);
    };
    window.addEventListener("mousemove", moved);
    return () => {
      window.clearTimeout(rest);
      window.removeEventListener("mousemove", moved);
      page.classList.remove("film-hand");
      over = true;
      cancelAnimationFrame(frame);
      voices.forEach(voice => voice.pause());
      void awake?.release();
      holding(inSight(), () => page.classList.remove("film-playing"));
      remeasure.current();
      curtain?.removeAttribute("data-closed");
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchstart", touched);
      window.removeEventListener("touchmove", slid);
      window.removeEventListener("touchend", lifted);
      window.removeEventListener("touchcancel", lifted);
      // Stopped halfway: the scene finishes quickly, so its words are there to read. His face in colour stays as it is.
      const reeling = drive.current;
      const until = Number(reeling?.scene.dataset.still) || 1;
      const finish = () => {
        if (!reeling || drive.current !== reeling) return;
        reeling.t = Math.max(reeling.t, Math.min(until, reeling.t + 0.05));
        redraw.current();
        if (reeling.t < until) requestAnimationFrame(finish);
        else if (until < 1 && reeling.t < 0.99) reeling.held = window.scrollY;
        else drive.current = null;
      };
      finish();
    };
  }, [playing, take, scenes]);

  const go = useCallback(async (index: number) => {
    const scene = scenes()[index];
    if (!scene) return;
    heading.current = index;
    // While it plays, the film goes on from there.
    if (playing) return setTake(value => value + 1);
    const mine = ++hop.current;
    dark.current?.setAttribute("data-closed", "");
    await Promise.all([pause(0.25), Promise.race([ready(scene), pause(1.5)])]);
    if (mine !== hop.current) return;
    drive.current = null;
    jumped.current = true;
    window.scrollTo({ top: restOf(scene), behavior: "instant" });
    await pause(0.06);
    if (mine !== hop.current) return;
    heading.current = null;
    picked.current = index;
    dark.current?.removeAttribute("data-closed");
  }, [playing, scenes]);

  /** Safari lets the film start a voice later on only if a tap has started it once before. */
  const wake = useCallback(() => reel.current?.querySelectorAll("audio").forEach(voice => {
    if (!voice.paused || voice.currentTime) return;
    voice.play().catch(() => undefined);
    voice.pause();
  }), []);

  // A voice stays in its own scene.
  useEffect(() => {
    scenes().forEach((scene, index) => { if (index !== here) scene.querySelectorAll("audio").forEach(voice => voice.pause()); });
  }, [here, scenes]);

  const toggle = useCallback(() => {
    if (!playing) wake();
    setBegun(true);
    if (playing) reel.current?.querySelector<HTMLButtonElement>("[data-run][data-running]")?.click();
    setPlaying(!playing);
  }, [playing, wake]);

  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.key === "Shift") return;
      const on = event.target instanceof Element ? event.target : null;
      if (on?.closest("input, textarea, select, dialog, [role=dialog]")) return;
      const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
      if (by) {
        event.preventDefault();
        void go((heading.current ?? here) + by);
      } else if (event.key === " " && !on?.closest("button, summary")) {
        event.preventDefault();
        if (!event.repeat) toggle();
      } else if (!on?.closest(".film-bar")) {
        setPlaying(false);
      }
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, [go, toggle, here]);

  useEffect(() => {
    const changed = () => setFull(Boolean(document.fullscreenElement));
    const begin = (event: MouseEvent) => {
      if (!(event.target instanceof Element) || !event.target.closest("[data-play]")) return;
      event.preventDefault();
      wake();
      setBegun(true);
      setPlaying(true);
    };
    const page = reel.current;
    // The big-screen page opens the film already running.
    const opened = window.location.hash === "#play" ? window.setTimeout(() => { setBegun(true); setPlaying(true); }, 600) : 0;
    document.addEventListener("fullscreenchange", changed);
    page?.addEventListener("click", begin);
    return () => {
      window.clearTimeout(opened);
      document.removeEventListener("fullscreenchange", changed);
      page?.removeEventListener("click", begin);
    };
  }, [wake]);

  return (
    <main ref={reel} className="film premiere">
      {children}
      <div ref={dark} className="film-cut" aria-hidden="true" />
      <div className="film-bar" role="group" aria-label="The film">
        <button type="button" onClick={toggle} className={begun && !playing ? "film-carry" : undefined} aria-label={playing ? "Pause" : begun ? "Carry on with the film" : "Play"}>
          {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
          {begun && !playing && <span aria-hidden="true">Carry on</span>}
        </button>
        <p aria-live="off">{chapters[here]?.label}</p>
        <ol>
          {chapters.map((chapter, index) => (
            <li key={chapter.id}>
              <a href={`#${chapter.id}`} aria-label={chapter.label} aria-current={index === here ? "step" : undefined} data-gone={index <= here ? "" : undefined} onClick={(event: Tap) => { event.preventDefault(); void go(index); }} />
            </li>
          ))}
        </ol>
        {canFill && (
          <button
            type="button"
            className="film-full"
            aria-label={full ? "Leave full screen" : "Full screen"}
            onClick={() => void (full ? document.exitFullscreen() : document.documentElement.requestFullscreen())}
          >
            {full ? <Minimize2 aria-hidden="true" /> : <Maximize2 aria-hidden="true" />}
          </button>
        )}
      </div>
    </main>
  );
}
