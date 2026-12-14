import assert from "node:assert/strict";
import { test } from "node:test";
import { DROP_MAX, DROP_MIN, MODES } from "../lib/config";
import { buildLayout } from "../lib/layout";
import { PlinkoPhysics, STEP_MS, type LandEvent } from "../lib/physics";
import { seededRng } from "../lib/rng";
import { slotFromX } from "../lib/scoring";
import type { BallTypeId, ModeId } from "../types/plinko";
import { simulate } from "./sim";

test("every ball from every drop position reaches a slot on its own, in a few seconds", () => {
  for (const mode of Object.keys(MODES) as ModeId[]) {
    for (const x of [DROP_MIN, (DROP_MIN + DROP_MAX) / 2, DROP_MAX]) {
      const { lands, seconds, forced } = simulate(mode, x, 40, "classic", 3);
      assert.equal(lands.length, 40);
      assert.equal(forced, 0, `${mode} @ ${x}: the safety net was needed`);
      assert.ok(Math.max(...seconds) < 9, `${mode} @ ${x}: a ball took ${Math.max(...seconds)}s`);
    }
  }
});

test("every ball type lands, inside the board", () => {
  const layout = buildLayout(MODES.classic, seededRng(99));
  for (const type of ["classic", "golden", "heavy", "bouncy", "lucky", "neon"] as BallTypeId[]) {
    const { lands, forced } = simulate("classic", 180, 25, type, 5);
    assert.equal(forced, 0, type);
    for (const l of lands) {
      assert.ok(l.x >= 0 && l.x <= layout.width);
      assert.ok(slotFromX(layout, l.x) >= 0);
    }
  }
});

test("a ball is reported once, and its body is removed", () => {
  const layout = buildLayout(MODES.classic, seededRng(1));
  const lands: LandEvent[] = [];
  const physics = new PlinkoPhysics(layout, seededRng(1), { onLand: (e) => lands.push(e) });
  for (let i = 0; i < 8; i++) physics.drop(i, 150 + i * 10, "classic");
  assert.equal(physics.ballCount, 8);
  for (let i = 0; i < 60 * 120 && physics.ballCount > 0; i++) physics.update(STEP_MS);
  assert.equal(physics.ballCount, 0);
  assert.equal(lands.length, 8);
  assert.equal(new Set(lands.map((l) => l.id)).size, 8);
  // Time keeps passing and nothing is reported again.
  for (let i = 0; i < 600; i++) physics.update(STEP_MS);
  assert.equal(lands.length, 8);
  physics.destroy();
});

test("balls never leave the board, even if thrown at a wall", () => {
  const layout = buildLayout(MODES.classic, seededRng(1));
  const physics = new PlinkoPhysics(layout, seededRng(2), { onLand: () => {} });
  physics.drop(0, -500, "classic");
  physics.drop(1, 9999, "classic");
  let steps = 0;
  while (physics.ballCount > 0 && steps++ < 60 * 120) {
    physics.update(STEP_MS);
    for (const v of physics.views()) {
      assert.ok(v.x >= -1 && v.x <= layout.width + 1, `x=${v.x}`);
      assert.ok(v.y <= layout.height + 1);
    }
  }
  assert.equal(physics.ballCount, 0);
});

test("results are the same for the same seed, and differ between seeds", () => {
  const a = simulate("classic", 180, 15, "classic", 4).lands.map((l) => l.x.toFixed(2));
  const b = simulate("classic", 180, 15, "classic", 4).lands.map((l) => l.x.toFixed(2));
  const c = simulate("classic", 180, 15, "classic", 5).lands.map((l) => l.x.toFixed(2));
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, c);
});

test("a long frame does not change where a ball lands", () => {
  const layout = buildLayout(MODES.classic, seededRng(1));
  const run = (frameMs: number) => {
    const out: LandEvent[] = [];
    const physics = new PlinkoPhysics(layout, seededRng(7), { onLand: (e) => out.push(e) });
    physics.drop(0, 170, "classic");
    for (let t = 0; t < 20_000 && out.length === 0; t += frameMs) physics.update(frameMs);
    physics.destroy();
    return out[0].x;
  };
  assert.equal(run(1000 / 60).toFixed(3), run(1000 / 120).toFixed(3));
});

test("the edge slots are rare from the middle and the average payout is sane", () => {
  const layout = buildLayout(MODES.classic, seededRng(1));
  const { lands } = simulate("classic", 180, 300, "classic", 21);
  const edge = lands.filter((l) => {
    const s = slotFromX(layout, l.x);
    return s === 0 || s === 8;
  }).length;
  assert.ok(edge / lands.length < 0.16, `edge share ${edge / lands.length}`);
  const average = lands.reduce((sum, l) => sum + layout.multipliers[slotFromX(layout, l.x)], 0) / lands.length;
  assert.ok(average > 1 && average < 3.5, `average multiplier ${average}`);
});

test("special pegs in Chaos never trap a ball", () => {
  const { lands, forced } = simulate("chaos", 180, 60, "classic", 12);
  assert.equal(lands.length, 60);
  assert.equal(forced, 0);
});
