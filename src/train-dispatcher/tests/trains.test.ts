import assert from "node:assert/strict";
import { test } from "node:test";
import { CAPACITY_TIERS, POINTS_PER_DELIVERY, TRAIN_SPEED } from "../engine/constants";
import { addTrain, createLine, fitCarriage, setLoop } from "../engine/network";
import { buildRouting, waitCost } from "../engine/routing";
import { drainEvents, step } from "../engine/sim";
import { addPassenger, ids, run, runUntil, testGame } from "./helpers";
import { checkInvariants } from "./invariants";

test("a train accelerates, travels to the next station, dwells and turns back at the end", () => {
  const g = testGame([
    { shape: "circle", x: 200, y: 300 },
    { shape: "square", x: 500, y: 300 },
  ]);
  const [a, b] = ids(g.stations);
  createLine(g, [a, b]);
  const t = g.trains[0];
  step(g, 1 / 60);
  assert.equal(t.state, "dwelling");
  run(g, 1.2);
  assert.equal(t.state, "moving");
  const early = t.speed;
  run(g, 0.5);
  assert.ok(t.speed > early && t.speed <= TRAIN_SPEED, "speeds up smoothly");
  assert.ok(runUntil(g, () => t.state === "dwelling" && t.fromId === b, 20), "reaches the far end");
  assert.ok(t.speed === 0);
  assert.equal(t.dir, -1, "turns back at the end");
  assert.ok(runUntil(g, () => t.state === "dwelling" && t.fromId === a, 20), "comes back");
});

test("passengers board, ride and are delivered for points", () => {
  const g = testGame([
    { shape: "circle", x: 200, y: 300 },
    { shape: "triangle", x: 350, y: 300 },
    { shape: "square", x: 500, y: 300 },
  ]);
  const [a, b, c] = ids(g.stations);
  const p = addPassenger(g, g.stations[0], "square");
  createLine(g, [a, b, c]);
  step(g, 1 / 60);
  assert.deepEqual(g.trains[0].riders, [p], "boards straight away");
  assert.ok(runUntil(g, () => g.stats.delivered === 1, 30));
  assert.equal(g.score, POINTS_PER_DELIVERY);
  assert.equal(g.stations[2].waiting.length, 0);
  assert.equal(g.trains[0].riders.length, 0);
  const events = drainEvents(g);
  assert.ok(events.some((e) => e.type === "deliver" && e.stationId === c));
});

test("passengers refuse trains that cannot take them, or go the wrong way", () => {
  const g = testGame([
    { shape: "circle", x: 100, y: 300 },
    { shape: "triangle", x: 500, y: 300 },
    { shape: "square", x: 600, y: 300 },
    { shape: "star", x: 600, y: 500 },
  ]);
  const [a, b, c] = ids(g.stations);
  const toStar = addPassenger(g, g.stations[1], "star");
  const toSquare = addPassenger(g, g.stations[1], "square");
  createLine(g, [a, b, c]);
  addTrain(g, g.lines[0].id);
  const [first, second] = g.trains;
  assert.equal(second.fromId, c, "the second train starts at the far end");
  // The second train reaches the triangle first, heading away from the square.
  assert.ok(runUntil(g, () => second.state === "dwelling" && second.fromId === b, 10));
  assert.equal(second.dir, -1);
  assert.equal(second.riders.length, 0, "nobody boards toward the wrong end");
  assert.ok(g.stations[1].waiting.includes(toSquare));
  assert.ok(runUntil(g, () => first.state === "dwelling" && first.fromId === b, 20));
  assert.ok(first.riders.includes(toSquare), "boards the train heading for the square");
  assert.ok(g.stations[1].waiting.includes(toStar), "no route to the star, so they wait");
  assert.equal(waitCost(buildRouting(g), "star", b), Infinity);
});

test("passengers transfer between lines", () => {
  const g = testGame([
    { shape: "circle", x: 200, y: 200 },
    { shape: "triangle", x: 400, y: 200 },
    { shape: "square", x: 400, y: 450 },
  ]);
  const [a, b, c] = ids(g.stations);
  const p = addPassenger(g, g.stations[0], "square");
  createLine(g, [a, b]);
  createLine(g, [b, c]);
  const routing = buildRouting(g);
  assert.equal(waitCost(routing, "square", a), 1000 + 2, "one transfer, two stops");
  let changed = false;
  const done = runUntil(g, () => {
    if (g.stations[1].waiting.includes(p)) changed = true;
    return g.stats.delivered === 1;
  }, 60);
  assert.ok(done, "delivered");
  assert.ok(changed, "waited at the transfer station");
  assert.deepEqual(checkInvariants(g), []);
});

test("routes prefer fewer transfers over fewer stops", () => {
  const g = testGame([
    { shape: "circle", x: 100, y: 300 },
    { shape: "triangle", x: 250, y: 150 },
    { shape: "pentagon", x: 400, y: 150 },
    { shape: "hexagon", x: 550, y: 150 },
    { shape: "square", x: 700, y: 300 },
    { shape: "diamond", x: 400, y: 450 },
  ]);
  const [a, b, c, d, e, f] = ids(g.stations);
  createLine(g, [a, b, c, d, e]); // direct, 4 stops
  createLine(g, [a, f]);
  createLine(g, [f, e]); // 2 stops but a transfer
  const routing = buildRouting(g);
  assert.equal(waitCost(routing, "square", a), 4);
});

test("a loop served one way still gets everyone there", () => {
  const g = testGame([
    { shape: "circle", x: 200, y: 200 },
    { shape: "triangle", x: 500, y: 200 },
    { shape: "square", x: 500, y: 450 },
    { shape: "star", x: 200, y: 450 },
  ]);
  const [a, b, c, d] = ids(g.stations);
  createLine(g, [a, b, c, d, a]);
  assert.equal(g.lines[0].loop, true);
  assert.equal(g.trains[0].dir, 1);
  // The star is one stop backwards, but the only train goes forwards.
  addPassenger(g, g.stations[0], "star");
  assert.ok(runUntil(g, () => g.stats.delivered === 1, 60));
  assert.ok(setLoop(g, g.lines[0].id, false).ok);
});

test("trains carry at most their capacity, and carriages raise it", () => {
  const g = testGame([
    { shape: "circle", x: 200, y: 300 },
    { shape: "square", x: 500, y: 300 },
  ]);
  for (let i = 0; i < 20; i++) addPassenger(g, g.stations[0], "square");
  createLine(g, ids(g.stations));
  const t = g.trains[0];
  step(g, 1 / 60);
  assert.equal(t.riders.length, CAPACITY_TIERS[0]);
  assert.equal(g.stations[0].waiting.length, 14);
  g.resources.carriages = 2;
  assert.ok(fitCarriage(g, t.id).ok);
  assert.ok(fitCarriage(g, t.id).ok);
  assert.equal(fitCarriage(g, t.id).ok, false, "already advanced");
  assert.equal(g.resources.carriages, 0);
  assert.ok(runUntil(g, () => t.state === "dwelling" && t.fromId === g.stations[0].id && g.stats.delivered === 6, 30));
  assert.equal(t.riders.length, CAPACITY_TIERS[2], "advanced trains take 12");
  for (let i = 0; i < 2000; i++) {
    step(g, 1 / 60);
    assert.ok(t.riders.length <= CAPACITY_TIERS[2]);
  }
});
