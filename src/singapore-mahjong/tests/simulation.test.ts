import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_RULESET } from "../data/ruleset";
import type { Level, Ruleset } from "../types/mahjong";
import { playRound } from "./sim";

function run(levels: Level[], rounds: number, ruleset: Ruleset = DEFAULT_RULESET, from = 0) {
  let wins = 0;
  for (let seed = from; seed < from + rounds; seed++) if (playRound(levels, seed, ruleset).result!.type === "win") wins++;
  return wins;
}

test("thousands of rounds at the lower levels stay valid", () => {
  run([1, 1, 1, 1], 800);
  run([2, 2, 2, 2], 800);
  assert.ok(run([1, 2, 1, 2], 400) > 0);
});

test("rounds at the higher levels stay valid and mostly end in a win", () => {
  assert.ok(run([3, 3, 3, 3], 200) > 80);
  assert.ok(run([4, 4, 4, 4], 150) > 50);
  assert.ok(run([5, 5, 5, 5], 100) > 30);
  assert.ok(run([6, 6, 6, 6], 30) > 8);
});

test("every ruleset option stays valid", () => {
  run([3, 4, 2, 5], 150, {
    ...DEFAULT_RULESET,
    animals: true,
    deadWall: 0,
    minTai: 0,
    multipleWinners: "all",
    discardPayment: "shooter",
    missedWinLock: false,
    patterns: { ...DEFAULT_RULESET.patterns, sevenPairs: true },
    dealerRepeatsOnDraw: false,
  });
  run([1, 2, 3, 4], 150, { ...DEFAULT_RULESET, minTai: 3, robbingKong: false, deadWall: 30 });
});
