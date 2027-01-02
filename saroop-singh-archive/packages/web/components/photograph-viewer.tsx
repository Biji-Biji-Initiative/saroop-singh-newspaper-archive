"use client";

import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Columns2, Download, Ellipsis, HelpCircle, Newspaper, Send, Star, Wand2, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState,
  type KeyboardEvent, type MouseEvent, type ReactNode,
} from "react";
import { GAP, Reel } from "@/components/photograph-reel";
import { useStars } from "@/components/use-stars";
import { fitted, pair, type Box } from "@/lib/picture-motion";
import type { ViewerPhotograph, ViewerPicture } from "@/lib/viewer-photographs";

type Place = { photo: number; version: number };
type Compare = "off" | "slide" | "side";

const Opener = createContext<(photograph: string, picture: string) => void>(() => {});
const addressOf = (photograph: ViewerPhotograph, picture: ViewerPicture) => `/gallery/${photograph.id}?v=${picture.key}`;
const count = (versions: number) => `${versions} ${versions === 1 ? "version" : "versions"}`;

/** A picture on a page that opens to fill the screen. Without a script it is an ordinary link to the photograph. */
export function OpenPicture({ photograph, picture = "original", className, label, children }: {
  photograph: string; picture?: string; className?: string; label?: string; children: ReactNode;
}) {
  const open = useContext(Opener);
  const press = (event: MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    open(photograph, picture);
  };
  return <a href={`/gallery/${photograph}?v=${picture}`} className={className} aria-label={label} onClick={press}>{children}</a>;
}

/**
 * Keeps the address in step with the picture on the screen: every picture can be sent
 * to somebody, the phone's own Back puts it away, and a link somebody was sent opens it.
 */
export function PhotographViewer({ photographs, children }: { photographs: ViewerPhotograph[]; children: ReactNode }) {
  const router = useRouter();
  const [start, setStart] = useState<Place | null>(null);
  const openedHere = useRef(false);
  const opened = useRef(0);
  const shown = useRef(0);

  useEffect(() => {
    // Whoever swiped on to another photograph comes back to that one, not to where they started.
    const follow = () => {
      if (!openedHere.current || shown.current === opened.current) return;
      const id = photographs[shown.current].id;
      window.setTimeout(() => {
        const plate = document.querySelector<HTMLElement>(`a.plate[href^="/gallery/${id}?"]`);
        plate?.scrollIntoView({ block: "center", behavior: "instant" });
        plate?.focus({ preventScroll: true });
      }, 80);
    };
    const read = () => {
      const address = new URL(window.location.href);
      const key = address.searchParams.get("v");
      const photo = photographs.findIndex(photograph => address.pathname === `/gallery/${photograph.id}`);
      if (!key || photo < 0) {
        follow();
        openedHere.current = false;
        setStart(null);
        return;
      }
      setStart({ photo, version: Math.max(0, photographs[photo].pictures.findIndex(picture => picture.key === key)) });
    };
    const first = requestAnimationFrame(read);
    window.addEventListener("popstate", read);
    return () => {
      cancelAnimationFrame(first);
      window.removeEventListener("popstate", read);
    };
  }, [photographs]);

  const open = useCallback((id: string, key: string) => {
    const photo = photographs.findIndex(photograph => photograph.id === id);
    if (photo < 0) return;
    const version = Math.max(0, photographs[photo].pictures.findIndex(picture => picture.key === key));
    window.history.pushState(null, "", addressOf(photographs[photo], photographs[photo].pictures[version]));
    openedHere.current = true;
    opened.current = photo;
    shown.current = photo;
    setStart({ photo, version });
  }, [photographs]);

  const close = useCallback((photo: number) => {
    if (openedHere.current) {
      window.history.back();
      return;
    }
    // Somebody came straight to the picture: under it is the page about that photograph.
    setStart(null);
    router.replace(`/gallery/${photographs[photo].id}`);
  }, [photographs, router]);

  const show = useCallback((photo: number) => { shown.current = photo; }, []);

  return (
    <Opener.Provider value={open}>
      {children}
      {start && <FullScreen photographs={photographs} start={start} onShow={show} onClose={close} />}
    </Opener.Provider>
  );
}

function FullScreen({ photographs, start, onShow, onClose }: {
  photographs: ViewerPhotograph[]; start: Place; onShow: (photo: number) => void; onClose: (photo: number) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const foot = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(() => ({
    photo: start.photo,
    versions: photographs.map((_, index) => (index === start.photo ? start.version : 0)),
    from: start.version,
  }));
  const [reel] = useState(() => new Reel(start.photo, at.versions));
  const [screen, setScreen] = useState({ w: 0, h: 0, top: 0, bottom: 0, side: 0 });
  const [bare, setBare] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [compare, setCompare] = useState<Compare>("off");
  const [more, setMore] = useState(false);
  const [hint, setHint] = useState(false);
  const [said, setSaid] = useState("");
  const { starred, toggle } = useStars();

  useEffect(() => onShow(at.photo), [at.photo, onShow]);

  const photograph = photographs[at.photo];
  const version = at.versions[at.photo];
  const picture = photograph.pictures[version];
  const versions = photograph.pictures.length - 1;
  const still = screen.w > 0 && typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const area = useMemo<Box>(() => {
    const top = bare ? 0 : screen.top;
    const bottom = bare ? 0 : screen.bottom;
    return { x: screen.side, y: top, w: Math.max(1, screen.w - screen.side * 2), h: Math.max(1, screen.h - top - bottom) };
  }, [bare, screen]);

  const tall = area.h + GAP;

  const boxOf = useCallback((photo: number, index: number): Box => {
    const shown = photographs[photo].pictures[index];
    return compare === "side" && index > 0 ? area : fitted(shown.width, shown.height, area);
  }, [area, compare, photographs]);

  const leave = useCallback(() => onClose(reel.photo), [onClose, reel]);

  useLayoutEffect(() => {
    const box = dialog.current;
    if (!box) return;
    if (!box.open) box.showModal();
    // The keys work at once, and no button looks chosen before anybody chose it.
    box.focus();
    document.documentElement.classList.add("viewing");
    const measure = () => {
      // On a phone turned on its side the picture takes the whole height and the names stand beside it.
      const turned = box.clientHeight <= 480;
      setScreen({
        w: box.clientWidth,
        h: box.clientHeight,
        top: turned ? 0 : head.current?.offsetHeight || 0,
        bottom: turned ? 0 : foot.current?.offsetHeight || 0,
        side: window.matchMedia("(min-width: 900px) and (hover: hover)").matches ? 84 : 0,
      });
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(box);
    if (foot.current) watch.observe(foot.current);
    return () => {
      watch.disconnect();
      document.documentElement.classList.remove("viewing");
      box.close();
    };
  }, []);

  useEffect(() => {
    if (!stage.current) return;
    return reel.attach(stage.current, {
      land: (photo, next, from) => {
        setAt(now => ({ photo, versions: now.versions.map((item, index) => (index === photo ? next : item)), from }));
        if (next > 0) {
          setHint(false);
          try { window.localStorage.setItem("saroop-swiped", "yes"); } catch { /* A private window shows the hint again next time. */ }
        }
      },
      rest: () => setAt(now => (now.from === now.versions[now.photo] ? now : { ...now, from: now.versions[now.photo] })),
      zoom: setZoomed,
      tap: () => setBare(now => !now),
      close: leave,
    });
  }, [leave, reel]);

  useLayoutEffect(() => {
    reel.arrange({ w: screen.w, h: screen.h, tall, counts: photographs.map(item => item.pictures.length), boxOf, sliding: compare === "slide", still });
  });

  // The address follows, a moment later: Safari refuses more than a hundred changes in half a minute.
  useEffect(() => {
    const later = window.setTimeout(() => {
      const address = addressOf(photograph, picture);
      if (window.location.pathname + window.location.search !== address) window.history.replaceState(null, "", address);
    }, 350);
    return () => window.clearTimeout(later);
  }, [photograph, picture]);

  // The first time, the picture lifts a little to show that there are more under it.
  useEffect(() => {
    let seen = false;
    try { seen = Boolean(window.localStorage.getItem("saroop-swiped")); } catch { /* Shown again. */ }
    if (seen || start.version > 0) return;
    const show = window.setTimeout(() => setHint(true), 500);
    const lift = window.setTimeout(() => reel.nudge(), 900);
    const again = window.setTimeout(() => reel.nudge(), 2300);
    // Said once. After that the picture is free.
    const gone = window.setTimeout(() => setHint(false), 7000);
    return () => [show, lift, again, gone].forEach(timer => window.clearTimeout(timer));
  }, [reel, start.version]);

  useEffect(() => {
    if (!said) return;
    const later = window.setTimeout(() => setSaid(""), 2200);
    return () => window.clearTimeout(later);
  }, [said]);

  const choose = (next: Compare) => {
    setBare(false);
    if (next !== "off" && version === 0) reel.go(at.photo, 1);
    if (next === "slide") reel.showSplit();
    reel.zoomBy(0);
    setCompare(next);
  };

  const send = async () => {
    const address = new URL(addressOf(photograph, picture), window.location.origin).href;
    setMore(false);
    if (navigator.share) {
      // Closing the phone's own sheet without sending is not a fault.
      await navigator.share({ title: `${photograph.heading} ${picture.name}`, url: address }).catch(() => undefined);
      return;
    }
    try {
      await navigator.clipboard.writeText(address);
      setSaid("Link copied");
    } catch {
      setSaid("The link is in the address bar");
    }
  };

  const keys = (event: KeyboardEvent) => {
    if (more || event.altKey || event.metaKey || event.ctrlKey) return;
    const act: Record<string, () => void> = {
      ArrowLeft: () => reel.by(-1, 0),
      ArrowRight: () => reel.by(1, 0),
      ArrowUp: () => reel.by(0, -1),
      ArrowDown: () => reel.by(0, 1),
      Home: () => reel.go(at.photo, 0),
      End: () => reel.go(at.photo, versions),
      "+": () => reel.zoomBy(1.5),
      "=": () => reel.zoomBy(1.5),
      "-": () => reel.zoomBy(1 / 1.5),
      "0": () => reel.zoomBy(0),
      c: () => choose(compare === "off" ? "slide" : "off"),
      s: () => toggle(picture.id === "original" ? photograph.id : picture.id),
    };
    if (!act[event.key]) return;
    event.preventDefault();
    act[event.key]();
  };

  const back = () => {
    if (more) setMore(false);
    else if (compare !== "off") setCompare("off");
    else leave();
  };

  const starId = picture.id === "original" ? photograph.id : picture.id;
  const isStarred = starred.includes(starId);
  const low = Math.floor(Math.min(at.from, version)) - 2;
  const high = Math.ceil(Math.max(at.from, version)) + 2;

  return (
    <dialog
      ref={dialog}
      tabIndex={-1}
      className="reel"
      data-bare={bare || undefined}
      data-zoomed={zoomed || undefined}
      aria-label={photograph.title}
      onCancel={event => { event.preventDefault(); back(); }}
      onKeyDown={keys}
    >
      <div ref={stage} className="reel-stage" data-testid="reel-stage">
        <div className="reel-rail">
          {screen.w > 0 && photographs.map((item, photo) => Math.abs(photo - at.photo) <= 1 && (
            <div key={item.id} data-column={photo} className="reel-column" style={{ left: photo * (screen.w + GAP) }}>
              {item.pictures.map((shown, index) => {
                const near = photo === at.photo ? index >= low && index <= high : index === at.versions[photo];
                if (!near) return null;
                const here = photo === at.photo && index === version;
                return (
                  <div key={shown.id} data-cell={`${photo}-${index}`} className="reel-cell" style={{ top: index * tall, width: screen.w, height: screen.h }} aria-hidden={!here}>
                    <div className="reel-figure">
                      <Shown photograph={item} picture={shown} compare={index > 0 ? compare : "off"} area={area} here={here} onMove={by => reel.moveSplit(by)} />
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <div ref={head} className="reel-head">
        <button type="button" className="reel-round" onClick={leave} aria-label="Close"><X /></button>
        <p className="reel-which"><strong>{photograph.heading}</strong><span>{at.photo + 1} of {photographs.length}</span></p>
        <button type="button" className="reel-round" aria-label="More about this picture" aria-expanded={more} onClick={() => setMore(true)}><Ellipsis /></button>
      </div>

      {versions > 0 && (
        <div className="reel-ticks" aria-hidden="true">
          {photograph.pictures.map((item, index) => <i key={item.id} data-here={index === version || undefined} />)}
        </div>
      )}

      <div className="reel-arrows">
        <button type="button" className="reel-round reel-previous" disabled={at.photo === 0} aria-label="Photograph before this" onClick={() => reel.by(-1, 0)}><ArrowLeft /></button>
        <button type="button" className="reel-round reel-next" disabled={at.photo === photographs.length - 1} aria-label="Next photograph" onClick={() => reel.by(1, 0)}><ArrowRight /></button>
        {versions > 0 && (
          <div className="reel-up-down">
            <button type="button" className="reel-round" disabled={version === 0} aria-label="Version above" onClick={() => reel.by(0, -1)}><ArrowUp /></button>
            <button type="button" className="reel-round" disabled={version === versions} aria-label="Version below" onClick={() => reel.by(0, 1)}><ArrowDown /></button>
          </div>
        )}
      </div>

      {hint && versions > 0 && !bare && !zoomed && (
        <p className="reel-hint" style={{ bottom: screen.bottom + 14 }} aria-hidden="true">
          <ArrowUp /> <span className="reel-touch">Swipe up for {count(versions)}</span><span className="reel-mouse">{count(versions)}: press the down arrow</span>
        </p>
      )}
      {said && <p className="reel-hint" style={{ bottom: screen.bottom + 14 }} role="status">{said}</p>}

      <div ref={foot} className="reel-foot">
        <div className="reel-name">
          <h2>{picture.name}</h2>
          {compare === "off" && (
            <button type="button" className="reel-round" aria-pressed={isStarred} aria-label={isStarred ? "Take the star off" : "Star this one"} onClick={() => toggle(starId)}>
              <Star fill={isStarred ? "currentColor" : "none"} />
            </button>
          )}
          {versions > 0 && (compare === "off" ? (
            <button type="button" className="reel-pill" onClick={() => choose("slide")}><Columns2 /> Compare</button>
          ) : (
            <div className="reel-choice" role="group" aria-label="Compare with the original">
              <button type="button" aria-pressed={compare === "slide"} onClick={() => choose("slide")}>Slide</button>
              <button type="button" aria-pressed={compare === "side"} onClick={() => choose("side")}>Both</button>
              <button type="button" aria-label="Stop comparing" onClick={() => setCompare("off")}><X /></button>
            </div>
          ))}
          <p><b data-original={version === 0 || undefined}>{picture.label}</b>{versions > 0 && <span>{version === 0 ? count(versions) : `${version} of ${versions}`}</span>}</p>
        </div>
        {versions > 0 && <Strip key={photograph.id} photograph={photograph} version={version} starred={starred} onChoose={index => reel.go(at.photo, index)} />}
      </div>

      {more && <More photograph={photograph} picture={picture} onClose={() => setMore(false)} onSend={send} />}
      <p className="sr-only" aria-live="polite">{photograph.heading} {picture.name}. {picture.label}. {version + 1} of {versions + 1}.</p>
    </dialog>
  );
}

const placed = (box: Box) => ({ left: box.x, top: box.y, width: box.w, height: box.h });

function Shown({ photograph, picture, compare, area, here, onMove }: {
  photograph: ViewerPhotograph; picture: ViewerPicture; compare: Compare; area: Box; here: boolean; onMove: (by: number) => void;
}) {
  const original = photograph.pictures[0];
  const alt = picture === original ? photograph.title : `${picture.name}. ${picture.label} of: ${photograph.title}`;
  const [left, right] = compare === "side" ? pair(picture.width, picture.height, { ...area, x: area.x + 6, w: area.w - 12 }) : [null, fitted(picture.width, picture.height, area)];
  const image = (from: ViewerPicture, box: Box, text: string, over = false) => (
    // The small copy from the strip stands in until the large one is here.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={from.src} alt={text} draggable={false} decoding="async" fetchPriority={here ? "high" : "low"} data-over={over || undefined} style={{ ...placed(box), backgroundImage: `url("${from.thumb}")` }} />
  );
  const slide = (event: KeyboardEvent) => {
    const by = { ArrowLeft: -0.05, ArrowRight: 0.05 }[event.key];
    if (!by) return;
    event.preventDefault();
    event.stopPropagation();
    onMove(by);
  };
  return (
    <>
      {image(picture, right, alt)}
      {compare === "side" && left && image(original, left, "The original")}
      {compare === "slide" && (
        <>
          {image(original, right, "The original", true)}
          <div className="reel-line" style={placed(right)}>
            <button type="button" data-knob className="reel-knob" aria-label="Move the line between the original and the version" onKeyDown={slide}><ArrowLeft /><ArrowRight /></button>
          </div>
        </>
      )}
      {compare !== "off" && (
        <>
          <span className="reel-tag" data-original style={{ left: (left || right).x + 8, top: (left || right).y + 8 }}>The photograph</span>
          <span className="reel-tag" style={compare === "side" ? { left: right.x + 8, top: right.y + 8 } : { left: right.x + right.w - 8, top: right.y + 8, transform: "translateX(-100%)" }}>{picture.label.split(",")[0]}</span>
        </>
      )}
    </>
  );
}

function Strip({ photograph, version, starred, onChoose }: { photograph: ViewerPhotograph; version: number; starred: string[]; onChoose: (version: number) => void }) {
  const strip = useRef<HTMLDivElement>(null);
  const settled = useRef(false);
  useEffect(() => {
    const row = strip.current;
    const item = row?.children[version] as HTMLElement | undefined;
    if (!row || !item) return;
    row.scrollTo({ left: item.offsetLeft - (row.clientWidth - item.offsetWidth) / 2, behavior: settled.current ? "smooth" : "instant" });
    settled.current = true;
  }, [version]);
  return (
    <div ref={strip} className="reel-strip" role="group" aria-label="The photograph and its versions">
      {photograph.pictures.map((picture, index) => (
        <button key={picture.id} type="button" aria-current={index === version || undefined} aria-label={`${picture.name}. ${picture.label}`} onClick={() => onChoose(index)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={picture.thumb} alt="" draggable={false} decoding="async" />
          {starred.includes(index ? picture.id : photograph.id) && <Star fill="currentColor" />}
        </button>
      ))}
    </div>
  );
}

function familyDevice() {
  try {
    return window.localStorage.getItem("family-device") === "yes";
  } catch {
    return false;
  }
}

function More({ photograph, picture, onClose, onSend }: { photograph: ViewerPhotograph; picture: ViewerPicture; onClose: () => void; onSend: () => void }) {
  const [words, setWords] = useState<string | null>(null);
  const first = useRef<HTMLButtonElement>(null);
  // Only on a device where the family has signed in, and never for a photograph with children in it.
  const [mayMake] = useState(() => photograph.mayMake && familyDevice());
  useEffect(() => { first.current?.focus(); }, []);
  const read = () => {
    setWords("");
    fetch(`/photographs/instructions/${picture.instructions}`)
      .then(answer => (answer.ok ? answer.text() : Promise.reject(new Error(String(answer.status)))))
      .then(setWords)
      .catch(() => setWords("They could not be loaded. Please try again."));
  };
  return (
    <div className="reel-more" role="dialog" aria-modal="true" aria-label="About this picture" onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
      <div>
        <button ref={first} type="button" className="reel-round" onClick={onClose} aria-label="Close this"><X /></button>
        <h2>{picture.name}</h2>
        <p className="reel-more-label">{picture.label}</p>
        <p>{picture.story}</p>
        <p className="reel-more-line">{photograph.line}</p>
        <ul>
          <li><Link href={`/remember?photo=${photograph.id}`}><HelpCircle /> {photograph.printed ? "Add what you know" : "I know who this is"}</Link></li>
          <li><button type="button" onClick={onSend}><Send /> Send this picture</button></li>
          <li><a href={picture.download} download={`${photograph.title}, ${picture.name}`.replace(/[^\p{L}\p{N}]+/gu, "-").toLowerCase()}><Download /> Save this picture</a></li>
          {mayMake && <li><a href={`/studio?image=${photograph.id}&commission=1#new-render`}><Wand2 /> Make a new version</a></li>}
          {photograph.clipping && <li><Link href={`/articles/${photograph.clipping}`}><Newspaper /> Read the clipping</Link></li>}
        </ul>
        {picture.instructions && (words === null
          ? <button type="button" className="reel-words-open" onClick={read}>What the program was told</button>
          : <div className="reel-words"><h3>What the program was told</h3><pre>{words || "Loading…"}</pre></div>)}
      </div>
    </div>
  );
}
