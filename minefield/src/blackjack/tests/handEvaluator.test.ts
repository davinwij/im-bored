import assert from "node:assert/strict";
import { test } from "node:test";
import { describeHand, handValue, isBlackjack, isBust, isPair } from "../lib/handEvaluator";
import { hand } from "./helpers";

test("number cards count their face value and pictures count 10", () => {
  assert.equal(handValue(hand("2", "9")).total, 11);
  assert.equal(handValue(hand("J", "Q", "K")).total, 30);
  assert.equal(handValue(hand("10", "7")).total, 17);
});

test("an ace counts 11 when that doesn't bust the hand", () => {
  assert.deepEqual(handValue(hand("A", "6")), { total: 17, soft: true });
  assert.deepEqual(handValue(hand("A", "6", "10")), { total: 17, soft: false });
  assert.deepEqual(handValue(hand("A", "A")), { total: 12, soft: true });
  assert.deepEqual(handValue(hand("A", "A", "9")), { total: 21, soft: true });
  assert.deepEqual(handValue(hand("A", "A", "A", "A")), { total: 14, soft: true });
  assert.deepEqual(handValue(hand("A", "9", "A", "K")), { total: 21, soft: false });
});

test("blackjack is an ace and a ten-value card as the first two cards", () => {
  assert.equal(isBlackjack(hand("A", "K")), true);
  assert.equal(isBlackjack(hand("10", "A")), true);
  assert.equal(isBlackjack(hand("7", "7", "7")), false);
  assert.equal(isBlackjack(hand("A", "9")), false);
});

test("bust is over 21", () => {
  assert.equal(isBust(hand("10", "6", "6")), true);
  assert.equal(isBust(hand("10", "6", "5")), false);
});

test("pairs match on value, so a king and a 10 can be split", () => {
  assert.equal(isPair(hand("8", "8")), true);
  assert.equal(isPair(hand("K", "10")), true);
  assert.equal(isPair(hand("A", "K")), false);
  assert.equal(isPair(hand("8", "8", "8")), false);
});

test("hand descriptions", () => {
  assert.equal(describeHand(hand("A", "K")), "Blackjack");
  assert.equal(describeHand(hand("A", "K"), { natural: false }), "21");
  assert.equal(describeHand(hand("A", "6")), "Soft 17");
  assert.equal(describeHand(hand("10", "9", "5")), "Bust");
});
