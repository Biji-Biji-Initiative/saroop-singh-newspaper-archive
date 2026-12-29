"use client";

import { useLayoutEffect, useRef, useState } from "react";

const STEPS = [1, 1.6, 2.5, 4];

type Box = [number, number, number, number];

/** The whole scan. Tap it, or use the buttons, to go closer; "Find his name" goes straight there. */
export function ScanViewer({ image, width, height, name, alt }: { image: string; width: number; height: number; name?: Box; alt: string }) {
  const frame = useRef<HTMLDivElement>(null);
  const target = useRef<{ x: number; y: number }>({ x: 0.5, y: 0 });
  const [step, setStep] = useState(0);
  const [found, setFound] = useState(false);

  useLayoutEffect(() => {
    const box = frame.current;
    const picture = box?.querySelector("img");
    if (!box || !picture) return;
    box.scrollTo({
      left: target.current.x * picture.clientWidth - box.clientWidth / 2,
      top: target.current.y * picture.clientHeight - box.clientHeight / 2,
    });
  }, [step, found]);

  const rememberMiddle = () => {
    const box = frame.current;
    const picture = box?.querySelector("img");
    if (!box || !picture) return;
    target.current = {
      x: (box.scrollLeft + box.clientWidth / 2) / picture.clientWidth,
      y: (box.scrollTop + box.clientHeight / 2) / picture.clientHeight,
    };
  };

  const go = (next: number) => {
    rememberMiddle();
    setFound(false);
    setStep(Math.max(0, Math.min(STEPS.length - 1, next)));
  };

  const find = () => {
    if (!name || !frame.current) return;
    target.current = { x: (name[0] + name[2]) / 2 / width, y: (name[1] + name[3]) / 2 / height };
    // Close enough that his name is about a quarter of the frame across.
    const wanted = (frame.current.clientWidth * 0.25) / (((name[2] - name[0]) / width) * frame.current.clientWidth);
    const best = STEPS.findIndex(size => size >= wanted);
    setStep(best < 0 ? STEPS.length - 1 : best);
    setFound(true);
    // Already close, but scrolled away: move back to it.
    const picture = frame.current.querySelector("img");
    if (picture) {
      frame.current.scrollTo({
        left: target.current.x * picture.clientWidth - frame.current.clientWidth / 2,
        top: target.current.y * picture.clientHeight - frame.current.clientHeight / 2,
      });
    }
  };

  return (
    <div>
      <div
        ref={frame}
        tabIndex={0}
        role="group"
        aria-label="Scan of the clipping. Scroll to move around it."
        className="max-h-[80dvh] overflow-auto overscroll-x-contain border-2 border-ink bg-sheet"
      >
        <div className="relative" style={{ width: `${STEPS[step] * 100}%` }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={image}
            width={width}
            height={height}
            alt={alt}
            className={`block h-auto w-full ${step ? "cursor-zoom-out" : "cursor-zoom-in"}`}
            onClick={event => {
              const area = event.currentTarget.getBoundingClientRect();
              target.current = { x: (event.clientX - area.left) / area.width, y: (event.clientY - area.top) / area.height };
              setFound(false);
              setStep(step ? 0 : 2);
            }}
          />
          {found && name && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute border-[3px] border-ink"
              style={{
                left: `calc(${(name[0] / width) * 100}% - 7px)`,
                top: `calc(${(name[1] / height) * 100}% - 7px)`,
                width: `calc(${((name[2] - name[0]) / width) * 100}% + 14px)`,
                height: `calc(${((name[3] - name[1]) / height) * 100}% + 14px)`,
              }}
            />
          )}
        </div>
      </div>
      <div className="no-print mt-3 flex flex-wrap gap-2">
        {name && <button type="button" className="button button-marker" onClick={find}>Find his name</button>}
        <button type="button" className="button" onClick={() => go(step + 1)} disabled={step === STEPS.length - 1}>Closer</button>
        <button type="button" className="button" onClick={() => go(step - 1)} disabled={step === 0}>Back</button>
      </div>
    </div>
  );
}
