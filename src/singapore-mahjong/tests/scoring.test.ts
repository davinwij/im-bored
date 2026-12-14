import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_RULESET, validRuleset } from "../data/ruleset";
import { countKinds } from "../data/tiles";
import { decompose, isSevenPairs, isThirteenOrphans, isWinningShape, shanten } from "../engine/rules/handEvaluator";
import { scoreHand, settle, unitPoints, type WinContext } from "../engine/scoring/scoringEngine";
import { applyRound, createMatch } from "../engine/scoring/match";
import { emptyStats, isUnlocked, recordMatch } from "../engine/progression";
import type { Meld, Ruleset } from "../types/mahjong";
import { tiles } from "./helpers";

const rules = DEFAULT_RULESET;
const counts = (text: string) => countKinds(tiles(text));
const all = { ...rules.patterns, sevenPairs: true };

function score(text: string, extra: Partial<WinContext> & { open?: string[]; ruleset?: Ruleset } = {}) {
  const used = new Set<number>();
  const melds: Meld[] = (extra.open ?? []).map((t) => {
    const set = tiles(t, used);
    const chow = set[0] >> 2 !== set[1] >> 2;
    return { type: chow ? "chow" : set.length === 4 ? "kong" : "pong", tiles: set, concealed: false, from: 0 };
  });
  const concealed = tiles(text, used);
  return scoreHand({
    ruleset: rules,
    concealed,
    melds,
    flowers: [],
    winningTile: concealed[concealed.length - 1],
    method: "discard",
    seatWind: 1,
    roundWind: 0,
    ...extra,
  });
}
const names = (s: ReturnType<typeof score>) => s!.items.map((i) => i.label);

test("a standard hand is four sets and a pair", () => {
  assert.ok(isWinningShape(counts("123m 456p 789s EEE 55m"), 0, rules.patterns));
  assert.ok(!isWinningShape(counts("123m 456p 789s EEE 56m"), 0, rules.patterns));
  assert.ok(!isWinningShape(counts("123m 456p 789s EES 55m"), 0, rules.patterns));
  // Honours never form sequences, and sequences never cross suits.
  assert.ok(!isWinningShape(counts("ESW 456p 789s 111s 55m"), 0, rules.patterns));
  assert.ok(!isWinningShape(counts("89m 1p 456p 789s 111s 55m"), 0, rules.patterns));
  assert.ok(isWinningShape(counts("123m 55p"), 3, rules.patterns));
});

test("every reading of an ambiguous hand is found", () => {
  const readings = decompose(counts("111222333m 456p 77s"), 4);
  assert.equal(readings.length, 2);
  assert.ok(decompose(counts("11123456789999m"), 4).length >= 1);
});

test("seven pairs and thirteen orphans", () => {
  assert.ok(isSevenPairs(counts("11m 33m 55p 77p 99s EE RR")));
  assert.ok(!isWinningShape(counts("11m 33m 55p 77p 99s EE RR"), 0, rules.patterns));
  assert.ok(isWinningShape(counts("11m 33m 55p 77p 99s EE RR"), 0, all));
  assert.ok(isThirteenOrphans(counts("19m 19p 19s ESWNRGBB")));
  assert.equal(score("19m 19p 19s ESWNRGBB")!.tai, rules.maxTai);
  assert.equal(score("19m 19p 19s ESWNRGBB", { ruleset: { ...rules, patterns: { ...rules.patterns, thirteenOrphans: false } } }), null);
});

test("shanten counts tiles to ready", () => {
  assert.equal(shanten(counts("123m 456p 789s EEE 55m"), 0, rules.patterns), -1);
  assert.equal(shanten(counts("123m 456p 789s EEE 5m"), 0, rules.patterns), 0);
  assert.equal(shanten(counts("123m 456p 78s EE 11s 5m"), 0, rules.patterns), 1);
  assert.equal(shanten(counts("55p 23s"), 3, rules.patterns), 0);
  assert.ok(shanten(counts("147m 258p 369s ESWN"), 0, rules.patterns) >= 4);
});

test("the best reading wins", () => {
  // Readable as sequences or as triplets; triplets score more.
  const s = score("111222333m 555p 77s", { open: [] })!;
  assert.ok(names(s).includes("All triplets"));
});

test("a plain standard win", () => {
  const s = score("123m 456p 789s 234s 55m", { method: "selfDraw" })!;
  assert.ok(names(s).includes("Self-draw"));
  assert.ok(names(s).includes("Concealed hand"));
});

test("self-draw is worth one Tai more than the same discard win", () => {
  const open = ["123m"];
  const a = score("456p 789s EEE 55m", { open, method: "discard" })!;
  const b = score("456p 789s EEE 55m", { open, method: "selfDraw" })!;
  assert.equal(b.tai - a.tai, rules.tai.selfDraw);
});

test("dragon and wind triplets", () => {
  const s = score("456p RRR SSS 55m", { open: ["EEE"] })!;
  assert.deepEqual(names(s).sort(), ["Red Dragon triplet", "Round wind triplet", "Seat wind triplet"].sort());
  assert.equal(s.tai, 3);
});

test("flower bonuses depend on the seat", () => {
  const flowers = tiles("f2 f6"); // Summer and Orchid, both South
  const open = ["123m"];
  const mine = score("456p 789s 234s 55m", { open, flowers })!;
  assert.equal(mine.items.filter((i) => i.label.startsWith("Seat flower")).length, 2);
  const theirs = score("456p 789s 234s 55m", { open, flowers, seatWind: 0 })!;
  assert.equal(theirs.items.filter((i) => i.label.startsWith("Seat flower")).length, 0);
  const full = score("456p 789s 234s 55m", { open, flowers: tiles("f1 f2 f3 f4") })!;
  assert.ok(names(full).includes("All four seasons"));
});

test("suit patterns and limit hands", () => {
  assert.ok(names(score("123456789m 234m 55m")).includes("Pure suit"));
  assert.ok(names(score("123456789m EEE 55m")).includes("Mixed one suit"));
  assert.equal(score("EEE SSS WWW RRR GG")!.name, "All Honours");
  assert.equal(score("RRR GGG BBB 123m 55p")!.name, "Big Three Dragons");
  assert.equal(score("RRR GGG 123m 456s BB")!.name, "Small Three Dragons");
  assert.equal(score("EEE SSS WWW NNN 55p")!.tai, rules.maxTai);
});

test("seven pairs scores when enabled", () => {
  const ruleset = { ...rules, patterns: all };
  assert.ok(names(score("11m 33m 55p 77p 99s EE RR", { ruleset })).includes("Seven pairs"));
});

test("ping hu needs sequences, a plain pair and a two-sided wait", () => {
  const two = score("123m 456p 789s 55m 234s")!; // won on 4s: 23 waits two-sided
  assert.ok(names(two).includes("Ping Hu (no bonus tiles)"));
  const edge = score("456p 789s 234s 55m 123m")!; // won on 3m: edge wait
  assert.ok(!names(edge).some((n) => n.startsWith("Ping Hu")));
});

test("the limit caps Tai and the minimum is checked by the rules engine", () => {
  const s = score("123456789m 234m 55m", { method: "selfDraw", flowers: tiles("f2") })!;
  assert.equal(s.tai, rules.maxTai);
  assert.equal(score("456p 789s 234s 55m", { open: ["123m"], winningTile: 0 })!.tai, 0);
});

test("points double per Tai and always add to zero", () => {
  assert.equal(unitPoints(1, rules), 10);
  assert.equal(unitPoints(3, rules), 40);
  assert.deepEqual(settle(1, 1, null, rules), [-20, 60, -20, -20]);
  assert.deepEqual(settle(1, 1, 2, rules), [-10, 40, -20, -10]);
  assert.deepEqual(settle(1, 1, 2, { ...rules, discardPayment: "shooter" }), [0, 40, -40, 0]);
});

test("a saved ruleset is cleaned up", () => {
  const r = validRuleset({ minTai: 99, maxTai: 4, tai: { pureSuit: -3 }, discardPayment: "x", animals: "yes" });
  assert.equal(r.minTai, 4);
  assert.equal(r.tai.pureSuit, 0);
  assert.equal(r.discardPayment, "shared");
  assert.equal(r.animals, false);
  assert.deepEqual(validRuleset(null), rules);
});

test("the dealer stays on a win or draw, and winds move round", () => {
  let m = createMatch("tournament", 8);
  m = applyRound(m, { type: "draw", reason: "wallExhausted", deltas: [0, 0, 0, 0], wallLeft: 0 }, rules);
  assert.equal(m.dealer, 0);
  const lost = { type: "draw" as const, reason: "wallExhausted" as const, deltas: [0, 0, 0, 0], wallLeft: 0 };
  for (let i = 0; i < 4; i++) m = applyRound(m, lost, { ...rules, dealerRepeatsOnDraw: false });
  assert.equal(m.dealer, 0);
  assert.equal(m.roundWind, 1);
  assert.equal(createMatch("quick", 4).rounds, 1);
});

test("unlocking follows the rules and practice does not count", () => {
  let s = emptyStats();
  assert.ok(isUnlocked(1, s) && !isUnlocked(2, s));
  s = recordMatch(s, 1, "practice", "win", 1, 0);
  assert.equal(s.matches, 0);
  for (let i = 0; i < 3; i++) s = recordMatch(s, 1, "quick", "loss", 4, -10);
  assert.ok(isUnlocked(2, s) && !isUnlocked(3, s));
  for (let i = 0; i < 3; i++) s = recordMatch(s, 2, "quick", "win", 1, 10);
  assert.ok(isUnlocked(3, s) && !isUnlocked(4, s));
  for (let i = 0; i < 5; i++) s = recordMatch(s, 3, "quick", "win", 1, 10);
  assert.ok(isUnlocked(4, s) && !isUnlocked(5, s));
  assert.equal(s.bestStreak, 8);
});
