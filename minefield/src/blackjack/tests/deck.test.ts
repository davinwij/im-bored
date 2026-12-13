import assert from "node:assert/strict";
import { test } from "node:test";
import { cardKey, createDeck, createShoe, needsShuffle } from "../lib/deck";
import { shuffle } from "../lib/shuffle";
import { RULES } from "./helpers";

test("a deck has 52 different cards, 13 of each suit", () => {
  const deck = createDeck();
  assert.equal(deck.length, 52);
  assert.equal(new Set(deck.map((c) => c.id)).size, 52);
  for (const suit of ["spades", "hearts", "diamonds", "clubs"]) {
    assert.equal(deck.filter((c) => c.suit === suit).length, 13);
  }
});

test("a six-deck shoe holds 312 cards with unique ids", () => {
  const shoe = createShoe(6, 1);
  assert.equal(shoe.cards.length, 312);
  assert.equal(shoe.size, 312);
  assert.equal(new Set(shoe.cards.map((c) => c.id)).size, 312);
});

test("shuffling keeps every card exactly once", () => {
  const deck = createDeck();
  const mixed = shuffle(deck);
  assert.equal(mixed.length, 52);
  assert.deepEqual(new Set(mixed.map((c) => c.id)), new Set(deck.map((c) => c.id)));
  assert.notEqual(mixed, deck, "returns a new array");
});

test("Fisher-Yates puts each card in each position about equally often", () => {
  const counts = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
  for (let i = 0; i < 20_000; i++) shuffle([0, 1, 2, 3]).forEach((value, position) => counts[value][position]++);
  for (const row of counts) for (const n of row) assert.ok(n > 4_500 && n < 5_500, `skewed: ${n}`);
});

test("a shoe made mid-round leaves out the cards on the table", () => {
  const onTable = createDeck(0, 1).slice(0, 5);
  const shoe = createShoe(1, 2, Math.random, onTable);
  assert.equal(shoe.cards.length, 47);
  const keys = new Set(shoe.cards.map(cardKey));
  for (const card of onTable) assert.ok(!keys.has(cardKey(card)));
});

test("the shoe is reshuffled once it falls below the threshold", () => {
  const rules = { ...RULES, reshuffleAt: 0.25 };
  const shoe = createShoe(1, 1);
  assert.equal(needsShuffle(shoe, rules), false);
  assert.equal(needsShuffle({ ...shoe, cards: shoe.cards.slice(0, 12) }, rules), true);
  assert.equal(needsShuffle({ ...shoe, cards: shoe.cards.slice(0, 13) }, rules), false);
});
