import assert from "node:assert/strict";
import { test } from "node:test";
import { MAPS } from "../data/maps";
import { BUSY_AT, CRITICAL_AT, CROWDED_AT, OFFER_EVERY, OVERFLOW_SECONDS, WEEK_SECONDS } from "../engine/constants";
import { dailyConfig, todayKey } from "../engine/daily";
import { dist } from "../engine/geometry";
import { applyUpgrade, createGame, crowdLevel, drainEvents, efficiencyBonus, step } from "../engine/sim";
import { pointClear, segmentCrossing } from "../engine/terrain";
import { addPassenger, run, testGame } from "./helpers";

test("crowding levels follow the thresholds", () => {
  assert.equal(crowdLevel(CROWDED_AT - 1), 0);
  assert.equal(crowdLevel(CROWDED_AT), 1);
  assert.equal(crowdLevel(BUSY_AT), 2);
  assert.equal(crowdLevel(CRITICAL_AT - 1), 2);
  assert.equal(crowdLevel(CRITICAL_AT), 3);
});

test("a station warns as it fills, and only a long critical spell ends the game", () => {
  const g = testGame([
    { shape: "circle", x: 300, y: 300 },
    { shape: "square", x: 600, y: 300 },
  ]);
  const s = g.stations[0];
  for (let i = 0; i < BUSY_AT - 1; i++) addPassenger(g, s, "square");
  g.rules.spawnPassengers = true;
  g.time = 10;
  s.spawnClock = 0.99;
  s.demand = 50;
  step(g, 1 / 60);
  assert.ok(drainEvents(g).some((e) => e.type === "warning" && e.stationId === s.id), "warns at busy");
  g.rules.spawnPassengers = false;
  while (s.waiting.length < CRITICAL_AT) addPassenger(g, s, "square");
  step(g, 1 / 60);
  assert.equal(g.over, null, "reaching critical is not game over");
  run(g, OVERFLOW_SECONDS - 1);
  assert.equal(g.over, null, "still counting down");
  assert.ok(s.overflow > OVERFLOW_SECONDS - 1.5);
  run(g, 2);
  // Read through a call: the earlier asserts narrowed g.over to null.
  const over = ((game: typeof g) => game.over)(g);
  assert.ok(over, "the countdown ran out");
  assert.equal(over.stationId, s.id);
  assert.ok(drainEvents(g).some((e) => e.type === "gameover"));
  const t = g.time;
  step(g, 1);
  assert.equal(g.time, t, "a finished game does not advance");
});

test("the countdown winds back once a station clears", () => {
  const g = testGame([
    { shape: "circle", x: 300, y: 300 },
    { shape: "square", x: 600, y: 300 },
  ]);
  const s = g.stations[0];
  for (let i = 0; i < CRITICAL_AT; i++) addPassenger(g, s, "square");
  run(g, 10);
  const high = s.overflow;
  assert.ok(high > 9);
  s.waiting.length = 3;
  g.spawned -= CRITICAL_AT - 3;
  run(g, 10);
  assert.ok(Math.abs(s.overflow - (high - 5)) < 0.2, "recovers at half speed");
  run(g, 20);
  assert.equal(s.overflow, 0);
});

test("new stations appear spread out, clear of obstacles and reachable", () => {
  for (const map of MAPS) {
    for (const seed of [1, 2, 3]) {
      const g = createGame({ mapId: map.id, seed, mode: "endless", rules: { spawnPassengers: false } });
      assert.deepEqual(
        g.stations.map((s) => s.shape).sort(),
        ["circle", "square", "triangle"],
        "three different starting shapes",
      );
      run(g, WEEK_SECONDS * 16, 1 / 10);
      assert.ok(g.stations.length > 8, `${map.id} grows (${g.stations.length})`);
      assert.ok(g.stations.length <= map.maxStations);
      for (const s of g.stations) {
        assert.ok(pointClear(map, s, 20), `${map.id}: station ${s.id} is clear of obstacles`);
        const others = g.stations.filter((o) => o !== s);
        assert.ok(Math.min(...others.map((o) => dist(o, s))) >= map.spacing * 0.69, `${map.id}: no overlap`);
        assert.ok(
          others.some((o) => segmentCrossing(map, o, s) !== "blocked"),
          `${map.id}: station ${s.id} can be connected`,
        );
      }
    }
  }
});

test("weeks bring trains, efficiency points and an upgrade every five", () => {
  const g = testGame([
    { shape: "circle", x: 300, y: 300 },
    { shape: "square", x: 600, y: 300 },
  ]);
  const trains = g.resources.trains;
  run(g, WEEK_SECONDS * OFFER_EVERY + 0.5, 1 / 20);
  assert.equal(g.week, OFFER_EVERY + 1);
  assert.equal(g.resources.trains, trains + OFFER_EVERY, "a locomotive each week on Small Town");
  assert.equal(g.offers.length, 1);
  const offer = g.offers[0];
  assert.equal(offer.length, 3);
  assert.equal(new Set(offer).size, 3);
  const notOffered = (["line", "train", "crossing", "carriage", "speed", "dwell"] as const).find((u) => !offer.includes(u))!;
  assert.equal(applyUpgrade(g, notOffered), false, "only offered upgrades can be taken");
  const before = { ...g.resources, speed: g.speedLevel, dwell: g.dwellLevel };
  assert.ok(applyUpgrade(g, offer[0]));
  assert.equal(g.offers.length, 0);
  const after = { ...g.resources, speed: g.speedLevel, dwell: g.dwellLevel };
  assert.notDeepEqual(after, before, "the upgrade changed something");
});

test("each upgrade does what it says", () => {
  const g = testGame([{ shape: "circle", x: 300, y: 300 }], { start: { lines: 2, trains: 3, crossings: 1, carriages: 0 } });
  const cases = [
    ["line", () => g.resources.lines, 3],
    ["train", () => g.resources.trains, 4],
    ["crossing", () => g.resources.crossings, 2],
    ["carriage", () => g.resources.carriages, 1],
    ["speed", () => g.speedLevel, 1],
    ["dwell", () => g.dwellLevel, 1],
  ] as const;
  for (const [id, read, expected] of cases) {
    g.offers = [[id]];
    assert.ok(applyUpgrade(g, id));
    assert.equal(read(), expected, id);
  }
});

test("efficiency bonus is transparent", () => {
  assert.equal(efficiencyBonus(0, 100), 25);
  assert.equal(efficiencyBonus(50, 100), 13);
  assert.equal(efficiencyBonus(100, 100), 0);
  assert.equal(efficiencyBonus(0, 0), 0);
});

test("the daily network is the same for everyone on a date and changes by date", () => {
  const a = dailyConfig("2026-12-14");
  const b = dailyConfig("2026-12-14");
  assert.deepEqual(a, b);
  const games = [createGame(a), createGame(b)];
  for (const g of games) run(g, 200, 1 / 20);
  assert.deepEqual(
    games[0].stations.map((s) => [s.x, s.y, s.shape]),
    games[1].stations.map((s) => [s.x, s.y, s.shape]),
  );
  assert.equal(games[0].spawned, games[1].spawned);
  const seeds = new Set(["2026-12-14", "2026-12-15", "2026-12-16", "2027-01-01"].map((d) => dailyConfig(d).seed));
  assert.equal(seeds.size, 4);
  assert.match(todayKey(new Date(2026, 0, 5)), /^2026-01-05$/);
});
