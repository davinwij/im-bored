import assert from "node:assert/strict";
import { test } from "node:test";
import { bonusCombos, detectCombinations, isRun } from "../engine/scoring/combinationDetector";
import { DEFAULT_SCORING } from "../data/combinations";
import { card } from "./helpers";

const best = (...cards: ReturnType<typeof card>[]) => detectCombinations(cards).best;

test("single, pair, triple and four of a kind", () => {
  assert.equal(best(card("K"), card("3", "wave")), "single");
  assert.equal(best(card("7"), card("7", "wave"), card("2", "nature")), "pair");
  assert.equal(best(card("7"), card("7", "wave"), card("7", "nature")), "triple");
  assert.equal(best(card("7"), card("7", "wave"), card("7", "nature"), card("7", "shadow"), card("2")), "four");
});

test("the single's member is the highest card", () => {
  const ace = card("A", "wave");
  const result = detectCombinations([card("K"), ace, card("3", "nature")]);
  assert.deepEqual(result.members, [ace.id]);
});

test("same suit needs three or more cards; five makes an Element Chain", () => {
  assert.equal(best(card("2"), card("9")), "single");
  assert.equal(best(card("2"), card("9"), card("J")), "same-suit");
  assert.equal(best(card("2"), card("9"), card("J"), card("4"), card("6")), "element-chain");
});

test("sequences, with the Ace low or high but never wrapping", () => {
  assert.equal(best(card("3"), card("4", "wave"), card("5"), card("6", "nature"), card("7", "shadow")), "sequence");
  assert.equal(best(card("A"), card("2", "wave"), card("3"), card("4", "nature"), card("5", "shadow")), "sequence");
  assert.equal(best(card("10"), card("J", "wave"), card("Q"), card("K", "nature"), card("A", "shadow")), "sequence");
  assert.equal(isRun([13, 14, 2, 3, 4]), false);
  assert.equal(isRun([2, 3, 4, 5]), false);
});

test("five in a row of one suit is a Perfect Five and qualifies for everything it includes", () => {
  const result = detectCombinations([card("3", "wave"), card("4", "wave"), card("5", "wave"), card("6", "wave"), card("7", "wave")]);
  assert.equal(result.best, "perfect-five");
  for (const id of ["sequence", "element-chain", "same-suit", "single"] as const) assert.ok(result.qualifying.includes(id));
  assert.deepEqual(bonusCombos(result, DEFAULT_SCORING), [], "nothing outside the Perfect Five adds a bonus");
});

test("overlapping combinations not included in the best one add their base, once", () => {
  // A pair inside an Element Chain: possible with two copies of a card.
  const result = detectCombinations([card("7"), card("7"), card("2"), card("9"), card("K")]);
  assert.equal(result.best, "element-chain");
  assert.deepEqual(bonusCombos(result, DEFAULT_SCORING), ["pair"]);
  assert.deepEqual(bonusCombos(result, { ...DEFAULT_SCORING, overlap: "best" }), []);
});

test("Wild counts as any suit, Void sits out of the search but stays a member", () => {
  const wild = card("Q", "shadow", { modifier: "wild" });
  assert.equal(best(card("2"), card("5"), wild), "same-suit");
  const ghost = card("9", "wave", { modifier: "void" });
  const result = detectCombinations([card("K"), card("K", "nature"), ghost]);
  assert.equal(result.best, "pair");
  assert.ok(result.members.includes(ghost.id));
});

test("under The Silence, Wild and Void are ordinary cards", () => {
  const wild = card("Q", "shadow", { modifier: "wild" });
  assert.equal(detectCombinations([card("2"), card("5"), wild], { modifiers: false }).best, "single");
});

test("a pair needs the same rank, not just the same value", () => {
  assert.equal(best(card("K"), card("Q", "wave")), "single");
});
