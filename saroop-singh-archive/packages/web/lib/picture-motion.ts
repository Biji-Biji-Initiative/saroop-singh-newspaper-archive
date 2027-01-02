/** How the full-screen pictures move: springs that can be caught in flight, and the rules for where a swipe lands. */

const STIFFNESS = 210;
const DAMPING = 27;
const SLICE = 1 / 240;

export class Spring {
  value: number;
  velocity = 0;
  target: number;
  moving = false;
  private readonly rest: number;

  /** `rest` is the distance nobody can see, in the spring's own unit. */
  constructor(value: number, rest = 0.3) {
    this.value = value;
    this.target = value;
    this.rest = rest;
  }

  /** Follows the finger: no spring, no speed of its own. */
  hold(value: number) {
    this.value = value;
    this.target = value;
    this.velocity = 0;
    this.moving = false;
  }

  /** Lets go. The speed of the finger carries into the glide. */
  send(target: number, velocity = this.velocity) {
    this.target = target;
    this.velocity = velocity;
    this.moving = this.value !== target || velocity !== 0;
  }

  step(seconds: number) {
    if (!this.moving) return false;
    for (let left = seconds; left > 0; left -= SLICE) {
      const slice = Math.min(SLICE, left);
      this.velocity += (STIFFNESS * (this.target - this.value) - DAMPING * this.velocity) * slice;
      this.value += this.velocity * slice;
    }
    if (Math.abs(this.target - this.value) < this.rest && Math.abs(this.velocity) < this.rest * 12) this.hold(this.target);
    return this.moving;
  }
}

export const between = (low: number, value: number, high: number) => Math.min(high, Math.max(low, value));

/** Past the end the picture still follows, but less and less. */
export function stretch(past: number, room: number) {
  const give = Math.abs(past);
  return Math.sign(past) * ((give * 0.5 * room) / (give * 0.5 + room));
}

/**
 * Where a swipe lands: one step in the direction of a flick, back where it was when the
 * finger turned round, or the nearest picture when it was let go slowly. `start` is where
 * the last swipe was going, so a second flick before it arrives counts as another step.
 */
export function landing({ start, touched, furthest, position, speed, count }: {
  start: number; touched: number; furthest: number; position: number; speed: number; count: number;
}) {
  const moved = position - touched;
  const reached = position - start;
  const turnedRound = Math.sign(furthest - touched) !== Math.sign(moved);
  let step = 0;
  if (Math.abs(speed) > 0.45) step = Math.sign(speed) === Math.sign(moved) && !turnedRound ? Math.sign(speed) : 0;
  else if (Math.abs(moved) > 0.02 && Math.abs(reached) > 0.32) step = Math.sign(reached);
  return between(0, start + step, count - 1);
}

/**
 * How fast the finger was going when it left the glass, from its last tenth of a second. A busy
 * phone may report the finger once in all that time. Then the report before it counts too, or a
 * quick swipe would be taken for a finger that had stopped.
 */
export function speedOf(samples: { at: number; x: number; y: number }[], now: number) {
  const since = samples.findIndex(sample => now - sample.at < 100);
  if (since < 0) return { x: 0, y: 0 };
  const last = samples[samples.length - 1];
  const first = since === samples.length - 1 && since > 0 && last.at - samples[since - 1].at < 300 ? samples[since - 1] : samples[since];
  if (last.at - first.at < 8) return { x: 0, y: 0 };
  const seconds = (last.at - first.at) / 1000;
  return { x: (last.x - first.x) / seconds, y: (last.y - first.y) / seconds };
}

export type Box = { x: number; y: number; w: number; h: number };

/** The largest the whole picture can be inside a box, in the middle of it. */
export function fitted(width: number, height: number, box: Box): Box {
  const size = Math.min(box.w / width, box.h / height);
  const w = width * size;
  const h = height * size;
  return { x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h };
}

/** Two pictures beside each other or one above the other, whichever shows them larger. */
export function pair(width: number, height: number, box: Box, gap = 10): [Box, Box] {
  const half = (box.w - gap) / 2;
  const left = fitted(width, height, { ...box, w: half });
  const layer = (box.h - gap) / 2;
  const top = fitted(width, height, { ...box, h: layer });
  if (left.w >= top.w) return [left, { ...left, x: left.x + half + gap }];
  return [top, { ...top, y: top.y + layer + gap }];
}

/** The furthest a zoomed picture may be moved: its own edge stops at the edge of the screen. */
export function reach(picture: Box, size: number, screen: { w: number; h: number }) {
  const axis = (start: number, length: number, room: number) => {
    if (length * size > room) return [room - (start + length) * size, -start * size] as const;
    // Smaller than the screen: it stays in the middle, and at its own size exactly where it was laid out.
    const blend = between(0, (size - 1) / 0.5, 1);
    const middle = start + length / 2;
    const rest = middle + (room / 2 - middle) * blend - middle * size;
    return [rest, rest] as const;
  };
  return { x: axis(picture.x, picture.w, screen.w), y: axis(picture.y, picture.h, screen.h) };
}

/** The offset that keeps the point under the finger where it is while the size changes. */
export function zoomedAbout(point: { x: number; y: number }, from: { s: number; x: number; y: number }, size: number) {
  return {
    s: size,
    x: point.x - ((point.x - from.x) / from.s) * size,
    y: point.y - ((point.y - from.y) / from.s) * size,
  };
}
