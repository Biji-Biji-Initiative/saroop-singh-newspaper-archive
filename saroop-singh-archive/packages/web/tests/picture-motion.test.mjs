import assert from "node:assert/strict";
import test from "node:test";
import { Spring, fitted, landing, pair, reach, speedOf, stretch, zoomedAbout } from "../lib/picture-motion.ts";

const swipe = (over) => landing({ start: 3, touched: 3, furthest: over.position ?? 3, position: 3, speed: 0, count: 18, ...over });

test("a flick goes one picture on, however short, and never more than one", () => {
  assert.equal(swipe({ position: 3.08, speed: 2 }), 4);
  assert.equal(swipe({ position: 2.9, speed: -2 }), 2);
  assert.equal(swipe({ position: 3.9, speed: 9 }), 4);
});

test("a slow drag lands on the nearer picture", () => {
  assert.equal(swipe({ position: 3.2 }), 3);
  assert.equal(swipe({ position: 3.45 }), 4);
  assert.equal(swipe({ position: 2.5 }), 2);
});

test("a finger that turns round changes nothing", () => {
  assert.equal(swipe({ position: 3.3, speed: -2, furthest: 3.5 }), 3);
  assert.equal(swipe({ position: 2.99, speed: -2, furthest: 3.4 }), 3, "even when it ends a little past where it began");
});

test("a second flick before the first has landed counts as another", () => {
  assert.equal(swipe({ start: 4, touched: 3.6, position: 3.75, furthest: 3.75, speed: 2 }), 5);
  assert.equal(swipe({ start: 4, touched: 3.6, position: 3.5, furthest: 3.5, speed: -2 }), 3);
  assert.equal(swipe({ start: 4, touched: 3.6, position: 3.6, furthest: 3.6, speed: 0 }), 4, "a touch that only stops it lets it arrive");
});

test("the first and the last picture are the ends", () => {
  assert.equal(swipe({ start: 0, touched: 0, position: -0.1, furthest: -0.1, speed: -3 }), 0);
  assert.equal(swipe({ start: 17, touched: 17, position: 17.1, furthest: 17.1, speed: 3 }), 17);
  assert.ok(stretch(400, 110) < 110, "past the end it gives, but never by more than the room there is");
  assert.ok(stretch(-50, 110) < 0);
});

test("the spring arrives, quickly and without swinging past by more than a hair", () => {
  const spring = new Spring(0, 0.0006);
  spring.send(1, 3);
  let frames = 0;
  let furthest = 0;
  while (spring.step(1 / 60)) {
    frames += 1;
    furthest = Math.max(furthest, spring.value);
    assert.ok(frames < 90, "it must come to rest");
  }
  assert.equal(spring.value, 1);
  assert.ok(frames < 45, `${frames} frames is too slow`);
  assert.ok(furthest < 1.03);
});

test("the speed of the finger is that of its last tenth of a second", () => {
  const samples = [{ at: 0, x: 0, y: 0 }, { at: 200, x: 0, y: 200 }, { at: 250, x: 0, y: 200 }, { at: 300, x: 0, y: 200 }];
  assert.deepEqual(speedOf(samples, 305), { x: 0, y: 0 });
  assert.equal(speedOf([{ at: 0, x: 0, y: 0 }, { at: 50, x: -50, y: 0 }], 55).x, -1000);
});

test("a quick swipe still counts on a phone too busy to report the finger often", () => {
  const swiped = speedOf([{ at: 0, x: 0, y: 420 }, { at: 120, x: 0, y: 340 }, { at: 240, x: 0, y: 250 }], 245);
  assert.equal(swiped.y, -750);
  const rested = [{ at: 0, x: 0, y: 420 }, { at: 120, x: 0, y: 250 }];
  assert.deepEqual(speedOf(rested, 400), { x: 0, y: 0 }, "a finger that stopped before it lifted was not swiping");
  assert.deepEqual(speedOf([...rested, { at: 700, x: 0, y: 249 }], 705), { x: 0, y: 0 }, "nor was one that stopped and trembled");
});

test("a few slow frames bring a picture as far as many quick ones", () => {
  const quick = new Spring(0, 0.001);
  const slow = new Spring(0, 0.001);
  quick.send(1);
  slow.send(1);
  for (let frame = 0; frame < 30; frame++) quick.step(0.016);
  for (let frame = 0; frame < 3; frame++) slow.step(0.16);
  assert.ok(Math.abs(quick.value - slow.value) < 0.01, `${quick.value} and ${slow.value}`);
});

test("the whole picture fits, and zooming keeps the point under the finger", () => {
  assert.deepEqual(fitted(100, 200, { x: 0, y: 50, w: 400, h: 400 }), { x: 100, y: 50, w: 200, h: 400 });
  const point = { x: 120, y: 300 };
  const from = { s: 1, x: 0, y: 0 };
  const to = zoomedAbout(point, from, 2.5);
  assert.equal((point.x - to.x) / to.s, point.x);
  assert.equal((point.y - to.y) / to.s, point.y);
});

test("a picture at its own size has nowhere to be dragged to", () => {
  const limit = reach({ x: 20, y: 60, w: 350, h: 480 }, 1, { w: 390, h: 664 });
  assert.deepEqual([...limit.x, ...limit.y].map(value => Math.abs(Math.round(value))), [0, 0, 0, 0]);
});

test("two pictures are put whichever way shows them larger", () => {
  const phone = { x: 0, y: 0, w: 390, h: 480 };
  const [first, second] = pair(1280, 840, phone);
  assert.ok(second.y > first.y && second.x === first.x, "wide ones go under each other on a phone");
  const [left, right] = pair(800, 1200, { ...phone, w: 1200 });
  assert.ok(right.x > left.x && right.y === left.y);
});
