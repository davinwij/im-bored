import assert from "node:assert/strict";
import test from "node:test";
import { getMap } from "../data/maps";
import { segmentCrossing } from "../engine/terrain";
import { bend, layoutTracks, route } from "../render/tracks";
import type { Point } from "../types";

const octilinear = (points: Point[]) =>
  points.slice(1).every((b, i) => {
    const dx = Math.abs(b.x - points[i].x);
    const dy = Math.abs(b.y - points[i].y);
    return dx < 1e-6 || dy < 1e-6 || Math.abs(dx - dy) < 1e-6;
  });

test("a bend is made of straight and 45 degree legs", () => {
  for (const b of [{ x: 100, y: 30 }, { x: -40, y: 90 }, { x: 50, y: 50 }, { x: 0, y: -70 }]) {
    for (const diagonalFirst of [true, false]) assert.ok(octilinear(bend({ x: 0, y: 0 }, b, diagonalFirst)));
  }
  assert.equal(bend({ x: 0, y: 0 }, { x: 80, y: 0 }).length, 2);
  assert.equal(bend({ x: 0, y: 0 }, { x: 80, y: 30 }).length, 3);
});

test("a route crosses the same ground as the straight leg it was charged for", () => {
  const map = getMap("coastal-city");
  for (let x = 60; x < map.width - 60; x += 70) {
    for (let y = 60; y < map.height - 60; y += 70) {
      const a = { x, y };
      const b = { x: map.width - x, y: (y + 210) % map.height };
      const straight = segmentCrossing(map, a, b);
      const points = route(map, a, b);
      for (let i = 1; i < points.length; i++) {
        const c = segmentCrossing(map, points[i - 1], points[i]);
        if (points.length > 2) assert.ok(c === "none" || c === straight);
      }
    }
  }
});

test("lines sharing a corridor run side by side", () => {
  const segment = [{ x: 0, y: 0 }, { x: 100, y: 0 }];
  const [first, second] = layoutTracks(
    [
      { lineId: 1, loop: false, segments: [segment] },
      { lineId: 2, loop: false, segments: [[...segment].reverse()] },
    ],
    8,
  );
  assert.deepEqual(first[0].map((p) => p.y), [-4, -4]);
  assert.deepEqual(second[0].map((p) => p.y), [4, 4]);
});

test("lines that only cross stay where they are", () => {
  const [across, down] = layoutTracks(
    [
      { lineId: 1, loop: false, segments: [[{ x: 0, y: 0 }, { x: 100, y: 0 }]] },
      { lineId: 2, loop: false, segments: [[{ x: 50, y: -50 }, { x: 50, y: 50 }]] },
    ],
    8,
  );
  assert.deepEqual(across[0], [{ x: 0, y: 0 }, { x: 100, y: 0 }]);
  assert.deepEqual(down[0], [{ x: 50, y: -50 }, { x: 50, y: 50 }]);
});
