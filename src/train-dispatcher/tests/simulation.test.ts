/**
 * Headless games played by a bot that also makes random edits. Every state along the way must be
 * valid: every passenger is in exactly one place, no train stalls, nothing breaks the rules.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { MAP_IDS } from "../data/maps";
import { waitingCount } from "../engine/sim";
import { currentRouting, waitCost } from "../engine/routing";
import { step } from "../engine/sim";
import { checkInvariants } from "./invariants";
import { simulate, STALL_SECONDS } from "./sim";

test("2,000 short games keep every invariant", () => {
  const problems: string[] = [];
  let delivered = 0;
  for (let i = 0; i < 2000; i++) {
    const r = simulate(MAP_IDS[i % MAP_IDS.length], 10_000 + i, 90, { chaos: (i % 4) / 3 });
    problems.push(...r.problems);
    delivered += r.delivered;
    if (problems.length) break;
  }
  assert.deepEqual(problems, []);
  assert.ok(delivered > 2000 * 10, `passengers are being delivered (${delivered})`);
});

test("long games at the real timestep keep every invariant", () => {
  const problems: string[] = [];
  let weeks = 0;
  for (let i = 0; i < 40; i++) {
    const r = simulate(MAP_IDS[i % MAP_IDS.length], 20_000 + i, 600, { chaos: i % 2 ? 0.6 : 0.05, dt: 1 / 60, checkEvery: 60 });
    problems.push(...r.problems);
    weeks += r.game.week;
  }
  assert.deepEqual(problems, []);
  assert.ok(weeks / 40 > 5, "the bot survives several weeks on average");
});

test("once new passengers stop, everyone with a route is delivered", () => {
  for (let i = 0; i < 150; i++) {
    const mapId = MAP_IDS[i % MAP_IDS.length];
    const r = simulate(mapId, 30_000 + i, 60 + (i % 5) * 30, { chaos: (i % 3) / 2 });
    assert.deepEqual(r.problems, []);
    const game = r.game;
    if (game.over) continue;
    game.rules.spawnPassengers = false;
    game.rules.spawnStations = false;
    const deliveredBefore = game.stats.delivered;
    for (let s = 0; s < 400 * 20; s++) {
      // Keep the countdown away so the drain can finish.
      for (const st of game.stations) st.overflow = 0;
      step(game, 1 / 20);
      const routing = currentRouting(game);
      const busy = game.trains.some((t) => t.riders.length) || game.stations.some((st) => st.waiting.some((p) => waitCost(routing, p.dest, st.id) < Infinity));
      if (!busy) break;
      if (s % 200 === 0) {
        assert.deepEqual(checkInvariants(game), [], `${mapId}#${i}`);
        for (const t of game.trains) assert.ok(game.time - t.lastArrival < STALL_SECONDS, `${mapId}#${i}: train ${t.id} stalled`);
      }
    }
    const routing = currentRouting(game);
    for (const t of game.trains) assert.equal(t.riders.length, 0, `${mapId}#${i}: riders left on train ${t.id}`);
    for (const st of game.stations)
      for (const p of st.waiting)
        assert.equal(waitCost(routing, p.dest, st.id), Infinity, `${mapId}#${i}: passenger ${p.id} at ${st.id} could travel but was not carried`);
    assert.equal(game.spawned, game.stats.delivered + waitingCount(game));
    assert.ok(game.stats.delivered >= deliveredBefore);
  }
});

test("the same seed and the same moves give the same game", () => {
  const a = simulate("coastal-city", 77, 300, { chaos: 0.5 });
  const b = simulate("coastal-city", 77, 300, { chaos: 0.5 });
  assert.equal(a.delivered, b.delivered);
  assert.equal(a.game.score, b.game.score);
  assert.deepEqual(
    a.game.trains.map((t) => [t.x, t.y]),
    b.game.trains.map((t) => [t.x, t.y]),
  );
});
