import assert from "node:assert/strict";
import { test } from "node:test";
import {
  addTrain,
  createLine,
  crossingsFree,
  deleteLine,
  extendLine,
  insertStation,
  linesFree,
  removeStation,
  removeTrain,
  reverseLine,
  setLayout,
  setLoop,
  trainsFree,
  trainsOn,
} from "../engine/network";
import { addPassenger, ids, run, testGame } from "./helpers";
import { checkInvariants } from "./invariants";

const row = () =>
  testGame([
    { shape: "circle", x: 200, y: 300 },
    { shape: "triangle", x: 350, y: 300 },
    { shape: "square", x: 500, y: 300 },
    { shape: "circle", x: 650, y: 300 },
    { shape: "triangle", x: 350, y: 450 },
  ]);

test("a line through several stations gets a colour and a train", () => {
  const g = row();
  const [a, b, c, d] = ids(g.stations);
  const res = createLine(g, [a, b, c, d]);
  assert.ok(res.ok);
  const line = g.lines[0];
  assert.deepEqual(line.stations, [a, b, c, d]);
  assert.equal(line.color, 0);
  assert.equal(line.loop, false);
  assert.equal(trainsOn(g, line.id).length, 1);
  assert.equal(linesFree(g), 6);
  const second = createLine(g, [b, ids(g.stations)[4]]);
  assert.ok(second.ok);
  assert.equal(g.lines[1].color, 1, "each line has its own colour");
  assert.deepEqual(checkInvariants(g), []);
});

test("invalid lines are refused", () => {
  const g = row();
  const [a, b, c] = ids(g.stations);
  assert.equal(createLine(g, [a]).ok, false, "one station");
  assert.equal(createLine(g, [a, b, a, c]).ok, false, "a station twice");
  assert.equal(createLine(g, [a, 9999]).ok, false, "missing station");
  g.resources.lines = 1;
  assert.ok(createLine(g, [a, b]).ok);
  const third = createLine(g, [b, c]);
  assert.equal(third.ok, false, "no free line");
  assert.match(third.reason!, /No free lines/);
});

test("ending a drawn path on its first station makes a loop", () => {
  const g = row();
  const [a, b, , , e] = ids(g.stations);
  const res = createLine(g, [a, b, e, a]);
  assert.ok(res.ok);
  assert.equal(g.lines[0].loop, true);
  assert.deepEqual(g.lines[0].stations, [a, b, e]);
  assert.equal(extendLine(g, g.lines[0].id, "tail", ids(g.stations)[2]).ok, false, "a loop has no ends");
  assert.ok(setLoop(g, g.lines[0].id, false).ok);
  assert.equal(g.lines[0].loop, false);
});

test("lines extend at either end, take inserted stations and close into loops", () => {
  const g = row();
  const [a, b, c, d, e] = ids(g.stations);
  createLine(g, [b, c]);
  const id = g.lines[0].id;
  assert.ok(extendLine(g, id, "tail", d).ok);
  assert.ok(extendLine(g, id, "head", a).ok);
  assert.deepEqual(g.lines[0].stations, [a, b, c, d]);
  assert.equal(extendLine(g, id, "tail", b).ok, false, "no duplicate stations");
  assert.ok(insertStation(g, id, 1, e).ok);
  assert.deepEqual(g.lines[0].stations, [a, b, e, c, d]);
  assert.ok(extendLine(g, id, "tail", a).ok, "reaching the other end closes the loop");
  assert.equal(g.lines[0].loop, true);
  assert.deepEqual(checkInvariants(g), []);
});

test("removing stations edits the line, and a one-station line is deleted", () => {
  const g = row();
  const [a, b, c] = ids(g.stations);
  createLine(g, [a, b, c]);
  const id = g.lines[0].id;
  assert.ok(removeStation(g, id, b).ok);
  assert.deepEqual(g.lines[0].stations, [a, c]);
  const before = trainsFree(g);
  assert.ok(removeStation(g, id, a).ok);
  assert.equal(g.lines.length, 0);
  assert.equal(trainsFree(g), before + 1, "the train goes back to the depot");
});

test("trains keep running sensibly through edits", () => {
  const g = row();
  const [a, b, c, d, e] = ids(g.stations);
  createLine(g, [a, b, c, d]);
  const id = g.lines[0].id;
  addTrain(g, id);
  run(g, 3);
  removeStation(g, id, c);
  insertStation(g, id, 0, e);
  reverseLine(g, id);
  run(g, 1);
  setLayout(g, id, [d, b, a], false);
  assert.deepEqual(checkInvariants(g), []);
  for (const t of g.trains) assert.ok(g.lines[0].stations.includes(t.state === "moving" ? t.toId : t.fromId));
  run(g, 20);
  for (const t of g.trains) assert.ok(g.time - t.lastArrival < 20, "trains still reach stations");
});

test("deleting a line returns trains and drops riders at a station", () => {
  const g = row();
  const [a, b, c] = ids(g.stations);
  createLine(g, [a, b, c]);
  for (let i = 0; i < 4; i++) addPassenger(g, g.stations[0], "square");
  run(g, 2.5);
  assert.ok(g.trains[0].riders.length > 0, "the train picked people up");
  assert.ok(deleteLine(g, g.lines[0].id).ok);
  assert.equal(g.trains.length, 0);
  assert.deepEqual(checkInvariants(g), [], "nobody is lost");
});

test("removing a train refunds its carriages", () => {
  const g = row();
  const [a, b] = ids(g.stations);
  createLine(g, [a, b]);
  const carriages = g.resources.carriages;
  g.trains[0].tier = 1;
  g.resources.carriages--;
  assert.ok(removeTrain(g, g.lines[0].id).ok);
  assert.equal(g.resources.carriages, carriages);
});

test("reversing a line turns its trains around", () => {
  const g = row();
  const [a, b, c] = ids(g.stations);
  createLine(g, [a, b, c]);
  run(g, 2);
  const t = g.trains[0];
  assert.equal(t.state, "moving");
  assert.equal(t.toId, b);
  reverseLine(g, g.lines[0].id);
  assert.equal(t.toId, a);
  assert.equal(t.dir, -1);
});

test("water crossings use tokens and restricted zones block tracks", () => {
  // The Small Town pond spans x 785-940 around y 120.
  const g = testGame(
    [
      { shape: "circle", x: 740, y: 120 },
      { shape: "square", x: 975, y: 120 },
      { shape: "triangle", x: 740, y: 300 },
    ],
    { start: { crossings: 1 } },
  );
  const [a, b, c] = ids(g.stations);
  assert.ok(createLine(g, [a, b]).ok);
  assert.equal(crossingsFree(g), 0);
  const blocked = createLine(g, [c, b]);
  assert.equal(blocked.ok, false);
  assert.match(blocked.reason!, /bridge or tunnel/);
  deleteLine(g, g.lines[0].id);
  assert.equal(crossingsFree(g), 1, "deleting refunds the token");

  const m = testGame(
    [
      { shape: "circle", x: 560, y: 160 },
      { shape: "square", x: 780, y: 160 },
    ],
    { mapId: "metropolis" },
  );
  const res = createLine(m, ids(m.stations));
  assert.equal(res.ok, false);
  assert.match(res.reason!, /restricted/);
});

test("different lines may share stations and tracks", () => {
  const g = row();
  const [a, b, c] = ids(g.stations);
  assert.ok(createLine(g, [a, b, c]).ok);
  assert.ok(createLine(g, [c, b, a]).ok);
  assert.deepEqual(checkInvariants(g), []);
});
