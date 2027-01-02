"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const HIS_TIME = 126.8; // 2 min 6 4/5 sec
const OLD_RECORD = 127.8; // 2 min 7 4/5 sec
const RACE_YARDS = 880;
const LAP = 440;
const SIDE = 110; // two straights and two bends of 110 yards each

// Drawing units: 5 to a yard. The two dots keep to lanes either side of the kerb line.
const RADIUS = (SIDE / Math.PI) * 5;
const STRAIGHT = SIDE * 5;
const LEFT = 225;
const RIGHT = LEFT + STRAIGHT;
const MIDDLE = 222;

function place(yards: number, lane: number) {
  const radius = RADIUS + lane;
  const along = ((yards % LAP) + LAP) % LAP;
  const part = (along % SIDE) / SIDE;
  if (along < SIDE) {
    const angle = Math.PI * (0.5 - part);
    return [RIGHT + radius * Math.cos(angle), MIDDLE + radius * Math.sin(angle)];
  }
  if (along < SIDE * 2) return [RIGHT - STRAIGHT * part, MIDDLE - radius];
  if (along < SIDE * 3) {
    const angle = Math.PI * (-0.5 - part);
    return [LEFT + radius * Math.cos(angle), MIDDLE + radius * Math.sin(angle)];
  }
  return [LEFT + STRAIGHT * part, MIDDLE + radius];
}

/** What the drawing shows, as an SVG viewBox: the whole track, or the last yards before the line. */
const WHOLE = [6, 4, 988, 438];
const FINISH = [RIGHT - 290, MIDDLE + RADIUS - 75, 338, 150];
/** Race seconds: when the view starts to move in on the finish, and how long that takes. */
const CLOSE_IN = [14, 11];
/** In the film nobody waits for sixteen seconds: faster round the laps, and slower where it is decided. */
const filmSpeed = (seconds: number) => (seconds < HIS_TIME - CLOSE_IN[0] ? 24 : 5);

function clock(seconds: number) {
  const fifths = Math.floor(seconds * 5 + 1e-6);
  const whole = Math.floor(fifths / 5);
  return { minutes: Math.floor(whole / 60), seconds: String(whole % 60).padStart(2, "0"), fifths: fifths % 5 };
}

const track = (lane: number) => {
  const r = RADIUS + lane;
  return `M${LEFT},${MIDDLE + r} H${RIGHT} A${r},${r} 0 0 0 ${RIGHT},${MIDDLE - r} H${LEFT} A${r},${r} 0 0 0 ${LEFT},${MIDDLE + r} Z`;
};

export function Race() {
  const [state, setState] = useState<"ready" | "running" | "paused" | "done">("ready");
  const [realTime, setRealTime] = useState(false);
  const elapsed = useRef(0);
  const frame = useRef(0);
  const speed = useRef(8);
  const his = useRef<SVGCircleElement>(null);
  const old = useRef<SVGCircleElement>(null);
  const time = useRef<HTMLSpanElement>(null);
  const fifth = useRef<HTMLSpanElement>(null);
  const lap = useRef<HTMLSpanElement>(null);
  const drawing = useRef<SVGSVGElement>(null);
  const line = useRef<SVGTextElement>(null);

  const draw = useCallback((seconds: number) => {
    const [x, y] = place((seconds / HIS_TIME) * RACE_YARDS, -17);
    const [oldX, oldY] = place((seconds / OLD_RECORD) * RACE_YARDS, 17);
    his.current?.setAttribute("cx", x.toFixed(1));
    his.current?.setAttribute("cy", y.toFixed(1));
    old.current?.setAttribute("cx", oldX.toFixed(1));
    old.current?.setAttribute("cy", oldY.toFixed(1));
    // One second is about seven yards, too small to see on the whole track, so the finish is shown close up.
    const part = Math.min(1, Math.max(0, (seconds - (HIS_TIME - CLOSE_IN[0])) / CLOSE_IN[1]));
    const near = part * part * (3 - 2 * part);
    drawing.current?.setAttribute("viewBox", WHOLE.map((from, index) => (from + (FINISH[index] - from) * near).toFixed(1)).join(" "));
    if (line.current) line.current.style.opacity = String(1 - near);
    const now = clock(seconds);
    if (time.current) time.current.textContent = `${now.minutes}:${now.seconds}`;
    if (fifth.current) fifth.current.textContent = now.fifths ? `${now.fifths}/5` : "";
    if (lap.current) lap.current.textContent = seconds >= HIS_TIME ? "Finished" : seconds >= HIS_TIME / 2 ? "Last lap" : "First lap";
  }, []);

  const run = useCallback(() => {
    cancelAnimationFrame(frame.current);
    if (elapsed.current >= HIS_TIME) elapsed.current = 0;
    setState("running");
    let last = performance.now();
    const step = (now: number) => {
      // A phone that was asleep picks the race up where it left it.
      const pace = document.documentElement.classList.contains("film-playing") ? filmSpeed(elapsed.current) : speed.current;
      elapsed.current = Math.min(HIS_TIME, elapsed.current + (Math.min(now - last, 100) / 1000) * pace);
      last = now;
      draw(elapsed.current);
      if (elapsed.current >= HIS_TIME) setState("done");
      else frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  }, [draw]);

  const pause = () => {
    cancelAnimationFrame(frame.current);
    setState("paused");
  };

  useEffect(() => {
    // "Run the race" on the front page starts it, unless this reader has asked for less movement.
    if (window.location.hash === "#run" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      frame.current = requestAnimationFrame(run);
    }
    return () => cancelAnimationFrame(frame.current);
  }, [run]);

  const choose = (real: boolean) => {
    speed.current = real ? 1 : 8;
    setRealTime(real);
  };

  const [startX, startY] = place(0, -17);
  const [oldStartX, oldStartY] = place(0, 17);
  const [oldEndX] = place((HIS_TIME / OLD_RECORD) * RACE_YARDS, 17);
  const under = MIDDLE + RADIUS + 57;

  return (
    <div id="run" className="scroll-mt-16 min-[900px]:scroll-mt-24 min-[900px]:col-start-2 min-[900px]:row-span-3 min-[900px]:row-start-1">
      <div className="flex items-end justify-between gap-4">
        <p data-clock className="headline text-[clamp(4.5rem,min(25vw,22svh),13rem)] lining-nums leading-[0.8] tabular-nums text-marker" aria-hidden="true">
          <span ref={time}>0:00</span><span ref={fifth} className="fifths !text-[0.35em]" />
        </p>
        <p className="gothic pb-1 text-right text-2xl sm:text-3xl" aria-hidden="true"><span ref={lap}>{"Two laps"}</span></p>
      </div>
      <svg ref={drawing} viewBox={WHOLE.join(" ")} className="mt-5 block max-h-[52svh] w-full" role="img" aria-label="An oval running track with two dots: Saroop Singh in yellow, the old record in white.">
        <path d={track(0)} fill="none" stroke="#26332c" strokeWidth="76" />
        <path d={track(-38)} fill="none" stroke="#ecece9" strokeWidth="2.5" />
        <path d={track(0)} fill="none" stroke="#ecece9" strokeWidth="1.5" strokeDasharray="10 12" />
        <path d={track(38)} fill="none" stroke="#ecece9" strokeWidth="2.5" />
        <path d={`M${RIGHT},${MIDDLE + RADIUS - 42} V${MIDDLE + RADIUS + 42}`} stroke="#ecece9" strokeWidth="8" />
        <text ref={line} x={RIGHT - 14} y={MIDDLE + RADIUS - 56} textAnchor="end" fill="#ecece9" fontSize="46" className="gothic">Start and finish</text>
        <circle ref={old} cx={oldStartX} cy={oldStartY} r="15" fill="#fff" />
        <circle ref={his} cx={startX} cy={startY} r="19" fill="#fcd34d" />
        {state === "done" && (
          <g>
            <path d={`M${oldEndX.toFixed(1)},${under - 5} v10 M${oldEndX.toFixed(1)},${under} H${RIGHT} M${RIGHT},${under - 5} v10`} fill="none" stroke="#fcd34d" strokeWidth="2.5" />
            <text x={oldEndX - 8} y={under + 8} textAnchor="end" fill="#fcd34d" fontSize="24" className="gothic">7 yards</text>
          </g>
        )}
      </svg>
      <ul className="gothic mt-3 flex flex-wrap gap-x-6 gap-y-1 text-xl">
        <li className="flex items-center gap-2"><span className="inline-block size-4 rounded-full bg-marker" aria-hidden="true" /><span>Saroop Singh, 2 min 6<span className="fifths">4/5</span> sec</span></li>
        <li className="flex items-center gap-2"><span className="inline-block size-3.5 rounded-full bg-sheet" aria-hidden="true" /><span>The old record, 2 min 7<span className="fifths">4/5</span> sec</span></li>
      </ul>
      <div className="race-controls mt-5 flex flex-wrap items-center gap-3">
        <button type="button" data-run="" data-running={state === "running" ? "" : undefined} data-finished={state === "done" ? "" : undefined} className="button button-marker min-w-44" onClick={state === "running" ? pause : run}>
          {state === "running" ? "Pause" : state === "paused" ? "Carry on" : state === "done" ? "Run it again" : "Run the race"}
        </button>
        <div role="group" aria-label="Speed" className="flex">
          {[false, true].map(real => (
            <button
              key={String(real)}
              type="button"
              aria-pressed={realTime === real}
              onClick={() => choose(real)}
              className={`gothic min-h-[3.25rem] cursor-pointer border border-sheet px-4 text-xl ${realTime === real ? "bg-sheet text-ink" : "text-sheet"} ${real ? "rounded-r-full border-l-0 pr-5" : "rounded-l-full pl-5"}`}
            >
              {real ? "Real time" : "8 times faster"}
            </button>
          ))}
        </div>
      </div>
      <p className="mt-5 min-h-[4.8em] max-w-[38rem] sm:min-h-[3.2em]" role="status">
        {state === "done"
          ? <><span className="sr-only">Two minutes, six and four-fifths seconds. </span>The old record is still about 7 yards short of the line.</>
          : state === "running"
            ? "Both run at an even pace. The papers give only the finishing times."
            : realTime
              ? "In real time this takes just over two minutes, as it did that afternoon."
              : "The whole race takes 16 seconds at this speed. Both run at an even pace, because the papers give only the finishing times."}
      </p>
    </div>
  );
}
