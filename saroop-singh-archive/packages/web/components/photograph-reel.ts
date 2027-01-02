import { Spring, between, landing, reach, speedOf, stretch, zoomedAbout, type Box } from "@/lib/picture-motion";

/** The black between two pictures. */
export const GAP = 28;
const CLOSEST = 5;

type Point = { x: number; y: number };
type Mode = "wait" | "across" | "down" | "pan" | "split" | "pinch" | "done";

export type Arrangement = {
  w: number;
  h: number;
  /** From the top of one version to the top of the next. */
  tall: number;
  /** How many pictures each photograph has, the original included. */
  counts: number[];
  boxOf: (photo: number, version: number) => Box;
  /** The original lies over the version and a sideways drag moves the line between them. */
  sliding: boolean;
  still: boolean;
};

export type ReelEvents = {
  land: (photo: number, version: number, from: number) => void;
  rest: () => void;
  zoom: (zoomed: boolean) => void;
  tap: () => void;
  close: () => void;
};

/**
 * Photographs lie side by side and each has its versions under it. This moves them: it
 * follows the finger, lets go with the finger's own speed, and can be caught in flight.
 * It writes straight to the page, so no swipe waits for React.
 */
export class Reel {
  photo: number;
  readonly versions: number[];
  private readonly across: Spring;
  private readonly down: Spring[];
  private readonly size = new Spring(1, 0.001);
  private readonly left = new Spring(0);
  private readonly top = new Spring(0);
  private readonly pull = new Spring(0);
  private readonly split = new Spring(0.5, 0.0005);
  private arrangement: Arrangement = { w: 1, h: 1, tall: 1, counts: [], boxOf: () => ({ x: 0, y: 0, w: 1, h: 1 }), sliding: false, still: false };
  private events: ReelEvents | null = null;
  private stage: HTMLElement | null = null;
  private frame = 0;
  private last = 0;
  /** The picture the zoom belongs to. It keeps shrinking on its way out after a swipe to the next one. */
  private zoomed = "";
  private wasZoomed = false;
  private readonly fingers = new Map<number, Point>();
  private drag = {
    mode: "done" as Mode, from: { x: 0, y: 0 }, at: 0, mouse: false, past: 0,
    /** Where the swipe was when it was furthest from where it began. */
    furthest: 0,
    base: { across: 0, down: 0, left: 0, top: 0, split: 0, size: 1, apart: 1 },
    samples: [] as { at: number; x: number; y: number }[],
  };
  private tapped = { at: 0, x: 0, y: 0, timer: 0 };
  private wheel = { at: 0, size: 0, sum: 0, quiet: true };

  constructor(photo: number, versions: number[]) {
    this.photo = photo;
    this.versions = [...versions];
    this.across = new Spring(photo, 0.0006);
    this.down = versions.map(version => new Spring(version, 0.0006));
    this.zoomed = this.here();
  }

  get version() {
    return this.versions[this.photo];
  }

  private here() {
    return `${this.photo}-${this.versions[this.photo]}`;
  }

  attach(stage: HTMLElement, events: ReelEvents) {
    this.stage = stage;
    this.events = events;
    const block = (event: Event) => event.preventDefault();
    stage.addEventListener("pointerdown", this.press);
    stage.addEventListener("pointermove", this.move);
    stage.addEventListener("pointerup", this.release);
    stage.addEventListener("pointercancel", this.release);
    stage.addEventListener("wheel", this.roll, { passive: false });
    // Safari on a phone would also zoom the whole page.
    stage.addEventListener("gesturestart", block);
    return () => {
      stage.removeEventListener("pointerdown", this.press);
      stage.removeEventListener("pointermove", this.move);
      stage.removeEventListener("pointerup", this.release);
      stage.removeEventListener("pointercancel", this.release);
      stage.removeEventListener("wheel", this.roll);
      stage.removeEventListener("gesturestart", block);
      cancelAnimationFrame(this.frame);
      window.clearTimeout(this.tapped.timer);
      this.frame = 0;
      this.fingers.clear();
      this.stage = null;
      this.events = null;
    };
  }

  /** Called after every render, when the screen, the pictures on the page or the way of comparing may have changed. */
  arrange(arrangement: Arrangement) {
    const turned = arrangement.w !== this.arrangement.w || arrangement.h !== this.arrangement.h;
    this.arrangement = arrangement;
    if (turned) this.unzoom(false);
    this.paint();
  }

  /** Goes to a picture. Neighbours glide in; a jump along the strip runs past everything between. */
  go(photo: number, version: number, speed: { across?: number; down?: number } = {}) {
    const { counts, still } = this.arrangement;
    const toPhoto = between(0, photo, counts.length - 1);
    const toVersion = between(0, version, counts[toPhoto] - 1);
    if (toPhoto !== this.photo || toVersion !== this.version) this.unzoom(!still);
    const from = this.down[toPhoto].value;
    this.photo = toPhoto;
    this.versions[toPhoto] = toVersion;
    if (still) {
      this.across.hold(toPhoto);
      this.down[toPhoto].hold(toVersion);
    } else {
      this.across.send(toPhoto, speed.across);
      this.down[toPhoto].send(toVersion, speed.down);
    }
    this.events?.land(toPhoto, toVersion, from);
    this.run();
  }

  by(photos: number, versions: number) {
    if (photos) this.go(this.photo + photos, this.versions[between(0, this.photo + photos, this.versions.length - 1)]);
    else this.go(this.photo, this.version + versions);
  }

  /** A small lift and back, to show which way it goes. */
  nudge() {
    if (this.arrangement.still || this.fingers.size || this.across.moving) return;
    this.down[this.photo].send(this.version, 4.6);
    this.run();
  }

  /** The line between the two pictures slides in from the side, so it is plain what it does. */
  showSplit() {
    this.split.hold(this.arrangement.still ? 0.5 : 0.96);
    this.split.send(0.5);
    this.run();
  }

  moveSplit(by: number) {
    this.split.send(between(0, this.split.target + by, 1));
    this.run();
  }

  zoomBy(factor: number) {
    const { w, h } = this.arrangement;
    this.zoomTo({ x: w / 2, y: h / 2 }, this.size.target * factor);
  }

  private zoomTo(point: Point, wanted: number) {
    const { w, h, boxOf, still } = this.arrangement;
    this.own();
    const size = between(1, wanted, CLOSEST);
    const now = { s: this.size.value, x: this.left.value, y: this.top.value };
    const next = zoomedAbout(point, now, size);
    const limit = reach(boxOf(this.photo, this.version), size, { w, h });
    const to = [[this.size, size], [this.left, between(limit.x[0], next.x, limit.x[1])], [this.top, between(limit.y[0], next.y, limit.y[1])]] as const;
    for (const [spring, value] of to) {
      if (still) spring.hold(value);
      else spring.send(value, 0);
    }
    this.run();
  }

  private unzoom(glide: boolean) {
    for (const [spring, value] of [[this.size, 1], [this.left, 0], [this.top, 0]] as const) {
      if (glide) spring.send(value);
      else spring.hold(value);
    }
  }

  /** The zoom follows the picture in view. What is left of it on another picture ends here. */
  private own() {
    if (this.zoomed === this.here()) return;
    this.unzoom(false);
    this.paint();
    this.zoomed = this.here();
  }

  private spot(event: PointerEvent | WheelEvent): Point {
    const edge = this.stage!.getBoundingClientRect();
    return { x: event.clientX - edge.left, y: event.clientY - edge.top };
  }

  private press = (event: PointerEvent) => {
    if (event.button > 0 || !this.stage) return;
    try {
      this.stage.setPointerCapture(event.pointerId);
    } catch {
      // The finger had already left the glass. Its release still arrives.
    }
    this.fingers.set(event.pointerId, this.spot(event));
    if (this.fingers.size === 1) this.begin(event);
    else if (this.fingers.size === 2) this.beginPinch();
  };

  private begin(event: PointerEvent) {
    const column = this.down[this.photo];
    const inFlight = (spring: Spring) => spring.moving && Math.abs(spring.target - spring.value) > 0.04;
    const caught: Mode | null = inFlight(this.across) ? "across" : inFlight(column) ? "down" : null;
    this.across.hold(caught === "across" ? this.across.value : this.photo);
    column.hold(caught === "down" ? column.value : this.version);
    this.own();
    this.pull.hold(0);
    this.split.hold(this.split.value);
    const onLine = event.target instanceof Element && event.target.closest("[data-knob]");
    const from = this.spot(event);
    this.drag = {
      mode: onLine ? "split" : caught || "wait",
      from, at: event.timeStamp, mouse: event.pointerType === "mouse", past: 0,
      furthest: caught === "across" ? this.across.value : column.value,
      base: { across: this.across.value, down: column.value, left: 0, top: 0, split: this.split.value, size: 1, apart: 1 },
      samples: [{ at: event.timeStamp, ...from }],
    };
  }

  /** Takes hold of a zoomed picture where it is, even half way through growing. */
  private grasp() {
    for (const spring of [this.size, this.left, this.top]) spring.hold(spring.value);
    return { left: this.left.value, top: this.top.value, size: this.size.value };
  }

  private beginPinch() {
    const { mode } = this.drag;
    // A second finger in the middle of a swipe puts the picture back first.
    if (mode === "across" || mode === "down") {
      this.across.hold(this.photo);
      this.down[this.photo].hold(this.version);
      this.pull.hold(0);
    }
    const [one, two] = [...this.fingers.values()];
    this.drag = {
      ...this.drag,
      mode: "pinch",
      from: { x: (one.x + two.x) / 2, y: (one.y + two.y) / 2 },
      base: { ...this.drag.base, ...this.grasp(), apart: Math.max(20, Math.hypot(one.x - two.x, one.y - two.y)) },
    };
  }

  private move = (event: PointerEvent) => {
    if (!this.fingers.has(event.pointerId)) return;
    const point = this.spot(event);
    this.fingers.set(event.pointerId, point);
    const { drag, arrangement } = this;
    if (drag.mode === "pinch") return this.pinch();
    if (drag.mode === "done") return;
    drag.samples.push({ at: event.timeStamp, ...point });
    if (drag.samples.length > 24) drag.samples.shift();
    if (drag.mode === "wait") {
      const x = Math.abs(point.x - drag.from.x);
      const y = Math.abs(point.y - drag.from.y);
      if (Math.hypot(x, y) < (drag.mouse ? 4 : 7)) return;
      if (this.size.value > 1.01) {
        drag.mode = "pan";
        drag.base = { ...drag.base, ...this.grasp() };
      } else if (x > y) drag.mode = arrangement.sliding && this.version > 0 ? "split" : "across";
      else drag.mode = "down";
      drag.from = point;
      drag.furthest = drag.mode === "across" ? drag.base.across : drag.base.down;
      return;
    }
    const dx = point.x - drag.from.x;
    const dy = point.y - drag.from.y;
    const { w, h, tall, counts, boxOf } = arrangement;
    if (drag.mode === "across") {
      const room = w + GAP;
      const raw = between(this.photo - 1.2, drag.base.across - dx / room, this.photo + 1.2);
      const end = counts.length - 1;
      this.across.hold(raw < 0 ? stretch(raw * room, 110) / room : raw > end ? end + stretch((raw - end) * room, 110) / room : raw);
      if (Math.abs(raw - drag.base.across) > Math.abs(drag.furthest - drag.base.across)) drag.furthest = raw;
    } else if (drag.mode === "down") {
      const room = tall;
      const raw = between(this.version - 1.2, drag.base.down - dy / room, this.version + 1.2);
      const end = counts[this.photo] - 1;
      // Above the original there is nothing: pulling it down puts the picture away.
      this.pull.hold(raw < 0 ? -raw * room : 0);
      this.down[this.photo].hold(raw < 0 ? 0 : raw > end ? end + stretch((raw - end) * room, 110) / room : raw);
      if (Math.abs(raw - drag.base.down) > Math.abs(drag.furthest - drag.base.down)) drag.furthest = raw;
    } else if (drag.mode === "pan") {
      const limit = reach(boxOf(this.photo, this.version), this.size.value, { w, h });
      const x = drag.base.left + dx;
      const y = drag.base.top + dy;
      const inX = between(limit.x[0], x, limit.x[1]);
      const inY = between(limit.y[0], y, limit.y[1]);
      drag.past = x - inX;
      this.left.hold(inX + stretch(x - inX, 90));
      this.top.hold(inY + stretch(y - inY, 90));
    } else if (drag.mode === "split") {
      this.split.hold(between(0, drag.base.split + dx / (boxOf(this.photo, this.version).w * this.size.value), 1));
    }
    this.paint();
  };

  private pinch() {
    const [one, two] = [...this.fingers.values()];
    if (!two) return;
    const { base, from } = this.drag;
    const middle = { x: (one.x + two.x) / 2, y: (one.y + two.y) / 2 };
    const raw = base.size * (Math.hypot(one.x - two.x, one.y - two.y) / base.apart);
    const size = raw < 1 ? 1 - (1 - raw) * 0.4 : raw > CLOSEST ? CLOSEST + (raw - CLOSEST) * 0.25 : raw;
    this.size.hold(size);
    this.left.hold(middle.x - ((from.x - base.left) / base.size) * size);
    this.top.hold(middle.y - ((from.y - base.top) / base.size) * size);
    this.paint();
  }

  private release = (event: PointerEvent) => {
    if (!this.fingers.delete(event.pointerId)) return;
    const { drag, arrangement } = this;
    const { w, h, tall, counts, boxOf } = arrangement;
    if (drag.mode === "pinch") {
      const point = drag.from;
      const other = [...this.fingers.values()][0];
      this.zoomTo(other || point, this.size.value < 1.06 ? 1 : this.size.value);
      // The finger still on the glass goes on moving the picture.
      if (other) {
        for (const spring of [this.size, this.left, this.top]) spring.hold(spring.target);
        this.paint();
        drag.mode = this.size.value > 1.01 ? "pan" : "done";
        drag.from = other;
        drag.samples = [];
        drag.base = { ...drag.base, left: this.left.value, top: this.top.value, size: this.size.value };
      }
      return;
    }
    if (this.fingers.size) return;
    const speed = event.type === "pointercancel" ? { x: 0, y: 0 } : speedOf(drag.samples, event.timeStamp);
    const mode = drag.mode;
    drag.mode = "done";
    if (mode === "wait") {
      if (event.type !== "pointercancel" && event.timeStamp - drag.at < 400) this.tap(this.spot(event), drag.mouse, event.timeStamp);
      this.run();
    } else if (mode === "across") {
      const pace = -speed.x / (w + GAP);
      const photo = landing({ start: this.photo, touched: drag.base.across, furthest: drag.furthest, position: this.across.value, speed: pace, count: counts.length });
      this.go(photo, this.versions[photo], { across: pace });
    } else if (mode === "down" && this.pull.value > 0) {
      if (this.pull.value > 120 || speed.y > 650) {
        this.pull.send(h, Math.max(speed.y, 900));
        this.run();
        window.setTimeout(() => this.events?.close(), arrangement.still ? 0 : 150);
      } else {
        this.pull.send(0, speed.y);
        this.run();
      }
    } else if (mode === "down") {
      const pace = -speed.y / tall;
      const version = landing({ start: this.version, touched: drag.base.down, furthest: drag.furthest, position: this.down[this.photo].value, speed: pace, count: counts[this.photo] });
      this.go(this.photo, version, { down: pace });
    } else if (mode === "pan") {
      const onward = this.photo - Math.sign(drag.past);
      // Pushed well past its edge, a zoomed picture gives way to the next one.
      if (Math.abs(drag.past) > 100 && onward >= 0 && onward < counts.length) return this.go(onward, this.versions[onward]);
      const limit = reach(boxOf(this.photo, this.version), this.size.value, { w, h });
      this.left.send(between(limit.x[0], this.left.value + speed.x * 0.2, limit.x[1]), speed.x);
      this.top.send(between(limit.y[0], this.top.value + speed.y * 0.2, limit.y[1]), speed.y);
      this.run();
    }
  };

  private tap(point: Point, mouse: boolean, at: number) {
    const again = at - this.tapped.at < 320 && Math.hypot(point.x - this.tapped.x, point.y - this.tapped.y) < 44;
    window.clearTimeout(this.tapped.timer);
    this.tapped = { at: again ? 0 : at, ...point, timer: 0 };
    if (mouse || again) {
      const { w, h, boxOf } = this.arrangement;
      const box = boxOf(this.photo, this.version);
      const filling = Math.max(w / box.w, h / box.h);
      this.zoomTo(point, this.size.target > 1.05 ? 1 : filling > 1.7 && filling < 3 ? filling : 2.5);
      return;
    }
    this.tapped.timer = window.setTimeout(() => this.events?.tap(), 280);
  }

  private roll = (event: WheelEvent) => {
    event.preventDefault();
    const { w, h, boxOf } = this.arrangement;
    const lines = event.deltaMode === 1 ? 16 : 1;
    const x = event.deltaX * lines;
    const y = event.deltaY * lines;
    if (event.ctrlKey || event.metaKey) {
      this.own();
      const next = zoomedAbout(this.spot(event), { s: this.size.value, x: this.left.value, y: this.top.value }, between(1, this.size.value * Math.exp(-y / 110), CLOSEST));
      const limit = reach(boxOf(this.photo, this.version), next.s, { w, h });
      this.size.hold(next.s);
      this.left.hold(between(limit.x[0], next.x, limit.x[1]));
      this.top.hold(between(limit.y[0], next.y, limit.y[1]));
      this.run();
      return;
    }
    if (this.size.target > 1.01) {
      const limit = reach(boxOf(this.photo, this.version), this.size.value, { w, h });
      this.left.hold(between(limit.x[0], this.left.value - x, limit.x[1]));
      this.top.hold(between(limit.y[0], this.top.value - y, limit.y[1]));
      this.run();
      return;
    }
    // A trackpad goes on rolling after the fingers left it. One push is one picture.
    const main = Math.abs(x) > Math.abs(y) ? x : y;
    const push = Math.abs(main);
    if (event.timeStamp - this.wheel.at > 90 || push > this.wheel.size * 1.6 + 12) this.wheel = { ...this.wheel, quiet: true, sum: 0 };
    this.wheel.at = event.timeStamp;
    this.wheel.size = push;
    this.wheel.sum += main;
    if (!this.wheel.quiet || Math.abs(this.wheel.sum) < 24) return;
    this.wheel.quiet = false;
    const step = Math.sign(this.wheel.sum);
    if (main === x) this.by(step, 0);
    else this.by(0, step);
  };

  private run() {
    if (this.frame || !this.stage) return;
    this.last = 0;
    this.frame = requestAnimationFrame(this.tick);
  }

  private tick = (now: number) => {
    // A slow phone draws fewer frames, but the picture still arrives on time.
    const seconds = this.last ? Math.min(now - this.last, 160) / 1000 : 1 / 60;
    this.last = now;
    let moving = false;
    for (const spring of [this.across, ...this.down, this.size, this.left, this.top, this.pull, this.split]) moving = spring.step(seconds) || moving;
    this.paint();
    this.frame = moving ? requestAnimationFrame(this.tick) : 0;
    if (!moving) this.events?.rest();
  };

  private paint() {
    const stage = this.stage;
    if (!stage) return;
    const { w, h, tall } = this.arrangement;
    const rail = stage.firstElementChild as HTMLElement | null;
    if (!rail) return;
    rail.style.transform = `translate3d(${-this.across.value * (w + GAP)}px, 0, 0)`;
    for (const column of rail.children as HTMLCollectionOf<HTMLElement>) {
      const photo = Number(column.dataset.column);
      column.style.transform = `translate3d(0, ${-this.down[photo].value * tall}px, 0)`;
      for (const cell of column.children as HTMLCollectionOf<HTMLElement>) {
        const figure = cell.firstElementChild as HTMLElement;
        const size = this.size.value;
        figure.style.transform = cell.dataset.cell === this.zoomed && (size !== 1 || this.left.value || this.top.value)
          ? `translate3d(${this.left.value}px, ${this.top.value}px, 0) scale(${size})`
          : "";
        const pulled = cell.dataset.cell === this.here() ? this.pull.value : 0;
        cell.style.transform = pulled > 0 ? `translate3d(0, ${pulled}px, 0) scale(${1 - Math.min(pulled / (h * 2.5), 0.3)})` : "";
      }
    }
    const room = stage.parentElement!;
    room.style.setProperty("--split", String(this.split.value));
    room.style.setProperty("--size", String(this.size.value));
    room.style.setProperty("--veil", String(1 - Math.min(Math.max(this.pull.value, 0) / (h * 0.7), 1) * 0.9));
    room.style.setProperty("--away", String(1 - Math.min(Math.max(this.pull.value, 0) / 90, 1)));
    const zoomed = this.zoomed === this.here() && this.size.target > 1.02;
    if (zoomed !== this.wasZoomed) {
      this.wasZoomed = zoomed;
      this.events?.zoom(zoomed);
    }
  }
}
