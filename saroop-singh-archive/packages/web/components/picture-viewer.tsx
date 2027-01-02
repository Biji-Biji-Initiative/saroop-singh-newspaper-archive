"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";

export type NameBox = [number, number, number, number];

type Props = {
  /** The picture on the page. */
  children: ReactNode;
  /** The largest copy we have, loaded only when it is opened. */
  src: string;
  width: number;
  height: number;
  alt: string;
  /** Every place his name is on a clipping, in the picture's own pixels. */
  names?: NameBox[];
  /** The pieces of newspaper in the picture, when there is more in it than that. Only these are shown. */
  parts?: NameBox[];
  openLabel: string;
  /** A page to read, not a picture to look at: a tall one opens at its top, large enough for the print. */
  reading?: boolean;
};

type View = { size: number; x: number; y: number };
type Point = { x: number; y: number };

/** The pieces of newspaper as they are shown: one under the other on a phone, next to each other on a wide screen. */
function lay(parts: NameBox[], stacked: boolean) {
  const between = 14;
  let at = 0;
  const pieces = parts.map(part => {
    const piece = { part, x: stacked ? 0 : at, y: stacked ? at : 0, w: part[2] - part[0], h: part[3] - part[1] };
    at += (stacked ? piece.h : piece.w) + between;
    return piece;
  });
  return { pieces, wide: Math.max(...pieces.map(({ x, w }) => x + w)), tall: Math.max(...pieces.map(({ y, h }) => y + h)) };
}

const between = (low: number, value: number, high: number) => Math.min(high, Math.max(low, value));

/** A picture that opens to fill the screen. There you can pinch it, drag it, tap it twice, or use the buttons. */
export function PictureViewer({ children, src, width, height, alt, names, parts, openLabel, reading = false }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const picture = useRef<HTMLDivElement>(null);
  const mark = useRef<HTMLSpanElement>(null);
  const view = useRef<View>({ size: 1, x: 0, y: 0 });
  const fingers = useRef(new Map<number, Point>());
  const gesture = useRef({ moved: 0, at: 0, tap: { x: 0, y: 0, at: 0 } });
  const [opened, setOpened] = useState<"whole" | "name" | null>(null);
  const [which, setWhich] = useState(0);
  const [stacked, setStacked] = useState(false);
  const { pieces, wide, tall } = useMemo(() => lay(parts || [[0, 0, width, height]], stacked), [parts, width, height, stacked]);
  /** The place his name is printed, where its piece of newspaper now lies. */
  const name = useMemo((): NameBox | undefined => {
    const printed = names?.[which];
    const piece = printed && pieces.find(({ part }) => printed[0] < part[2] && printed[2] > part[0] && printed[1] < part[3] && printed[3] > part[1]);
    if (!piece) return undefined;
    const [dx, dy] = [piece.x - piece.part[0], piece.y - piece.part[1]];
    return [printed[0] + dx, printed[1] + dy, printed[2] + dx, printed[3] + dy];
  }, [names, pieces, which]);
  const [preview, setPreview] = useState("");
  const onPage = useRef<HTMLButtonElement>(null);

  const frame = () => {
    const box = stage.current;
    const w = box?.clientWidth || 1;
    const h = box?.clientHeight || 1;
    const whole = Math.min(w / wide, h / tall);
    // Shown whole, a tall clipping would be smaller here than it is on the page.
    const larger = ((onPage.current?.clientWidth || 0) * 1.35) / wide;
    const start = reading ? Math.min(w / wide, Math.max(whole, larger)) : whole;
    return { w, h, whole, start, closest: Math.max(whole * 4, start * 2, 3) };
  };

  const show = useCallback((next: View, glide = false) => {
    const { w, h, whole, start, closest } = frame();
    // No size means the size it opens at.
    const size = between(whole, next.size || start, closest);
    // A little room past the edge, so a word on the first or last line is not jammed against it.
    const place = (offset: number, room: number, length: number) => (length <= room ? (room - length) / 2 : between(room - length - 20, offset, 20));
    const x = place(next.x, w, wide * size);
    const y = place(next.y, h, tall * size);
    view.current = { size, x, y };
    const move = glide ? "transform 220ms ease-out" : "none";
    if (picture.current) {
      picture.current.style.transition = move;
      picture.current.style.transform = `translate(${x}px, ${y}px) scale(${size})`;
    }
    if (mark.current && name) {
      mark.current.style.transition = glide ? "all 220ms ease-out" : "none";
      mark.current.style.left = `${x + name[0] * size - 7}px`;
      mark.current.style.top = `${y + name[1] * size - 7}px`;
      mark.current.style.width = `${(name[2] - name[0]) * size + 14}px`;
      mark.current.style.height = `${(name[3] - name[1]) * size + 14}px`;
    }
    // frame() only reads the stage, so the picture's own size is all this depends on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, tall, wide]);

  /** Goes closer or further out, keeping the point under the finger where it is. */
  const zoomAt = useCallback((point: Point, size: number, glide = false) => {
    const { whole, closest } = frame();
    const now = view.current;
    const next = between(whole, size, closest);
    show({ size: next, x: point.x - ((point.x - now.x) / now.size) * next, y: point.y - ((point.y - now.y) / now.size) * next }, glide);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show]);

  const step = (by: number) => {
    const { w, h } = frame();
    zoomAt({ x: w / 2, y: h / 2 }, view.current.size * by, true);
  };

  const aimAtName = useCallback((glide: boolean) => {
    if (!name) return;
    const { w, h, whole, closest } = frame();
    // Close enough to read, with room beside the marked word for the rest of the line.
    const size = between(whole, (Math.min(w, 700) * 0.3) / (name[2] - name[0]), closest);
    show({ size, x: w / 2 - (name[0] + (name[2] - name[0]) * 0.9) * size, y: h / 2 - ((name[1] + name[3]) / 2) * size }, glide);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, show]);

  const open = (at: "whole" | "name") => {
    setWhich(0);
    setStacked(window.innerWidth < 700);
    setOpened(at);
    // The copy already on the page stands in while the large one arrives.
    setPreview(onPage.current?.querySelector("img")?.currentSrc || "");
    // A step in the history, so the phone's own Back closes the picture and stays on the page.
    window.history.pushState({ picture: true }, "");
  };
  const close = () => window.history.back();

  /** Goes to his name, and from there to the next place it is printed. */
  const find = () => {
    if (!names) return;
    if (opened !== "name") setOpened("name");
    else if (names.length > 1) setWhich((which + 1) % names.length);
    else aimAtName(true);
  };

  useEffect(() => {
    if (!opened) return;
    const box = dialog.current;
    const area = stage.current;
    if (!box || !area) return;
    const already = box.open;
    if (!already) box.showModal();
    if (opened === "name") aimAtName(already);
    else show({ size: 0, x: 0, y: 20 });

    const shut = () => {
      fingers.current.clear();
      box.close();
      setOpened(null);
    };
    const refit = () => show(view.current);
    // Written out here because the wheel must be stopped from scrolling the page.
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      const edge = area.getBoundingClientRect();
      zoomAt({ x: event.clientX - edge.left, y: event.clientY - edge.top }, view.current.size * Math.exp(-event.deltaY / 400));
    };
    window.addEventListener("popstate", shut);
    window.addEventListener("resize", refit);
    area.addEventListener("wheel", wheel, { passive: false });
    return () => {
      window.removeEventListener("popstate", shut);
      window.removeEventListener("resize", refit);
      area.removeEventListener("wheel", wheel);
    };
  }, [opened, aimAtName, show, zoomAt]);

  const spot = (event: ReactPointerEvent): Point => {
    const edge = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - edge.left, y: event.clientY - edge.top };
  };

  const down = (event: ReactPointerEvent) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    if (fingers.current.size === 0) gesture.current = { ...gesture.current, moved: 0, at: event.timeStamp };
    fingers.current.set(event.pointerId, spot(event));
  };

  const move = (event: ReactPointerEvent) => {
    const before = fingers.current.get(event.pointerId);
    if (!before) return;
    const now = spot(event);
    gesture.current.moved += Math.hypot(now.x - before.x, now.y - before.y);
    const other = [...fingers.current].find(([id]) => id !== event.pointerId)?.[1];
    fingers.current.set(event.pointerId, now);
    if (!other) {
      show({ ...view.current, x: view.current.x + now.x - before.x, y: view.current.y + now.y - before.y });
      return;
    }
    const apart = Math.hypot(now.x - other.x, now.y - other.y) / Math.max(1, Math.hypot(before.x - other.x, before.y - other.y));
    const middle = { x: (now.x + other.x) / 2, y: (now.y + other.y) / 2 };
    show({ ...view.current, x: view.current.x + (now.x - before.x) / 2, y: view.current.y + (now.y - before.y) / 2 });
    zoomAt(middle, view.current.size * apart);
  };

  const up = (event: ReactPointerEvent) => {
    if (!fingers.current.delete(event.pointerId) || fingers.current.size > 0) return;
    const { moved, at, tap } = gesture.current;
    if (event.type === "pointercancel" || moved > 10 || event.timeStamp - at > 400) return;
    const here = spot(event);
    const second = event.timeStamp - tap.at < 350 && Math.hypot(here.x - tap.x, here.y - tap.y) < 40;
    gesture.current.tap = { ...here, at: second ? 0 : event.timeStamp };
    // One click with a mouse, two taps with a finger: a finger that only touched the picture changes nothing.
    if (event.pointerType !== "mouse" && !second) return;
    const { whole, start } = frame();
    if (view.current.size > start * 1.05) zoomAt(here, start, true);
    else zoomAt(here, reading ? start * 1.8 : Math.max(whole * 2.6, 1), true);
  };

  const keys = (event: React.KeyboardEvent) => {
    const push = { ArrowLeft: [80, 0], ArrowRight: [-80, 0], ArrowUp: [0, 80], ArrowDown: [0, -80] }[event.key];
    if (push) show({ ...view.current, x: view.current.x + push[0], y: view.current.y + push[1] }, true);
    else if (event.key === "+" || event.key === "=") step(1.5);
    else if (event.key === "-") step(1 / 1.5);
    else return;
    event.preventDefault();
  };

  return (
    <div>
      <button ref={onPage} type="button" className="block w-full cursor-zoom-in" aria-label={`${openLabel}. ${alt}`} onClick={() => open("whole")}>
        {children}
      </button>
      <div className="no-print mt-3 flex flex-wrap gap-2">
        {names && <button type="button" className="button button-marker" onClick={() => open("name")}>Find his name</button>}
        <button type="button" className="button" onClick={() => open("whole")}>{openLabel}</button>
      </div>

      <dialog
        ref={dialog}
        className="viewer on-ink"
        aria-label={alt}
        onCancel={event => { event.preventDefault(); close(); }}
        onKeyDown={keys}
      >
        {opened && (
          <>
            <div ref={stage} className="viewer-stage" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
              <div ref={picture} className="viewer-sheet">
                {pieces.map(({ part, x, y, w, h }, index) => (
                  <div key={index} style={{ left: x, top: y, width: w, height: h }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} width={width} height={height} alt={index ? "" : alt} draggable={false} style={{ left: -part[0], top: -part[1], width, height, backgroundImage: preview ? `url("${preview}")` : undefined }} />
                  </div>
                ))}
              </div>
              {names && <span ref={mark} className="viewer-mark" hidden={opened !== "name"} aria-hidden="true" />}
            </div>
            <div className="viewer-bar">
              {names && (
                <button type="button" className="button button-marker" onClick={find}>
                  {opened === "name" && names.length > 1 ? `Next (${which + 1} of ${names.length})` : "Find his name"}
                </button>
              )}
              <button type="button" className="button" aria-label="Closer" onClick={() => step(1.6)}>+</button>
              <button type="button" className="button" aria-label="Further out" onClick={() => step(1 / 1.6)}>&minus;</button>
              <button type="button" className="button ml-auto" onClick={close}>Close</button>
            </div>
          </>
        )}
      </dialog>
    </div>
  );
}
