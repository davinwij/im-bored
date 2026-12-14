import assert from "node:assert/strict";
import { test } from "node:test";
import { MODES } from "../lib/config";
import { buildLayout } from "../lib/layout";
import { comboFactor, isNearMiss, nextCombo, scoreLanding, slotFromX } from "../lib/scoring";
import { seededRng } from "../lib/rng";

const classic = buildLayout(MODES.classic, seededRng(1));
const centerOf = (slot: number) => (slot + 0.5) * classic.slotWidth;

test("x maps to the slot beneath it and is clamped at the walls", () => {
  assert.equal(slotFromX(classic, 1), 0);
  assert.equal(slotFromX(classic, 39.9), 0);
  assert.equal(slotFromX(classic, 40.1), 1);
  assert.equal(slotFromX(classic, 180), 4);
  assert.equal(slotFromX(classic, -50), 0);
  assert.equal(slotFromX(classic, 999), 8);
});

test("slot points are 100 times the multiplier", () => {
  const expected = [10, 5, 2, 1, 0.5, 1, 2, 5, 10];
  expected.forEach((multiplier, slot) => {
    const result = scoreLanding({ layout: classic, x: centerOf(slot), ball: "classic", combo: 1, roll: 1 });
    assert.equal(result.multiplier, multiplier);
    if (multiplier < 5) assert.equal(result.points, 100 * multiplier);
  });
});

test("a perfect drop in the best slot adds a flat bonus on top of the combo", () => {
  const result = scoreLanding({ layout: classic, x: centerOf(0), ball: "classic", combo: 1, roll: 1 });
  assert.equal(result.perfect, true);
  assert.equal(result.combo, 2);
  assert.equal(result.slotPoints, 1250);
  assert.equal(result.points, 1250 + 500);
  const five = scoreLanding({ layout: classic, x: centerOf(1), ball: "classic", combo: 1, roll: 1 });
  assert.equal(five.perfect, false);
  assert.equal(five.points, 625);
});

test("combo grows on high landings and resets on anything else", () => {
  assert.equal(nextCombo(1, 5), 2);
  assert.equal(nextCombo(2, 10), 3);
  assert.equal(nextCombo(3, 4.99), 1);
  assert.equal(nextCombo(3, 2), 1);
  assert.equal(nextCombo(10, 10), 10);
  assert.equal(comboFactor(1), 1);
  assert.equal(comboFactor(5), 2);
});

test("a golden ball scores 20% more", () => {
  const plain = scoreLanding({ layout: classic, x: centerOf(2), ball: "classic", combo: 1, roll: 1 });
  const gold = scoreLanding({ layout: classic, x: centerOf(2), ball: "golden", combo: 1, roll: 1 });
  assert.equal(plain.points, 200);
  assert.equal(gold.points, 240);
});

test("a lucky ball pays a bonus only on a good roll", () => {
  const hit = scoreLanding({ layout: classic, x: centerOf(4), ball: "lucky", combo: 1, roll: 0.05 });
  const miss = scoreLanding({ layout: classic, x: centerOf(4), ball: "lucky", combo: 1, roll: 0.5 });
  const other = scoreLanding({ layout: classic, x: centerOf(4), ball: "classic", combo: 1, roll: 0.05 });
  assert.equal(hit.lucky, true);
  assert.equal(hit.points, 50 + 300);
  assert.equal(miss.points, 50);
  assert.equal(other.points, 50);
});

test("near miss: beside a high slot and close to the divider between them", () => {
  const edge = 2 * classic.slotWidth + 3; // slot 2 (2x), 3px from the 5x slot on its left
  assert.equal(isNearMiss(classic, edge, 2), true);
  assert.equal(isNearMiss(classic, centerOf(2), 2), false);
  assert.equal(isNearMiss(classic, edge, 1), false, "a high slot is never a near miss");
  assert.equal(isNearMiss(classic, centerOf(4), 4), false);
});

test("chaos has bigger multipliers, nine slots and special pegs", () => {
  const chaos = buildLayout(MODES.chaos, seededRng(3));
  assert.equal(chaos.multipliers.length, 9);
  assert.ok(Math.max(...chaos.multipliers) > 10);
  assert.ok(chaos.pegs.some((p) => p.kind !== "normal"));
  assert.ok(chaos.rows > classic.rows);
});
