import assert from "node:assert/strict";
import { test } from "node:test";
import { assertUniqueIds, createStandardDeck, rankValue } from "../engine/deck/deckFactory";
import { drawToHandSize, removeFromHand } from "../engine/deck/draw";
import { shuffle } from "../engine/deck/shuffle";
import { createRng, hashSeed, rngFor } from "../engine/random";
import { createRun } from "../engine/progression/runManager";

test("the starting deck has 52 different cards", () => {
  const { cards, nextId } = createStandardDeck();
  assert.equal(cards.length, 52);
  assert.equal(new Set(cards.map((c) => `${c.rank}-${c.suit}`)).size, 52);
  assert.equal(nextId, 53);
  assert.doesNotThrow(() => assertUniqueIds(cards));
  assert.throws(() => assertUniqueIds([...cards, cards[0]]), /Duplicate/);
});

test("card values: numbers count their rank, faces 10, the Ace 11", () => {
  assert.equal(rankValue("7"), 7);
  assert.equal(rankValue("K"), 10);
  assert.equal(rankValue("A"), 11);
});

test("the same seed gives the same numbers, a different seed different ones", () => {
  const a = createRng(42);
  const b = createRng(42);
  const listA = Array.from({ length: 20 }, () => a.next());
  assert.deepEqual(listA, Array.from({ length: 20 }, () => b.next()));
  const c = createRng(43);
  assert.notDeepEqual(listA, Array.from({ length: 20 }, () => c.next()));
  assert.equal(hashSeed("ABC"), hashSeed("ABC"));
  assert.equal(rngFor("S", "shop", 3).next(), rngFor("S", "shop", 3).next());
});

test("an Rng can be stopped and continued from its state", () => {
  const a = createRng(7);
  a.next();
  const resumed = createRng(a.state);
  assert.equal(a.next(), resumed.next());
});

test("shuffle keeps every item, is seeded, and leaves the input alone", () => {
  const items = Array.from({ length: 52 }, (_, i) => i);
  const once = shuffle(items, createRng(5));
  assert.deepEqual([...once].sort((x, y) => x - y), items);
  assert.deepEqual(once, shuffle(items, createRng(5)));
  assert.notDeepEqual(once, items);
  assert.deepEqual(items, Array.from({ length: 52 }, (_, i) => i));
});

test("drawing fills the hand from the top of the pile, and played cards leave", () => {
  const run = createRun({ seed: "DRAW" });
  const encounter = run.encounter!;
  assert.equal(encounter.hand.length, 8);
  assert.equal(encounter.drawPile.length, 44);
  const played = encounter.hand.slice(0, 3);
  const after = drawToHandSize(removeFromHand(encounter, played));
  assert.equal(after.hand.length, 8);
  assert.equal(after.drawPile.length, 41);
  assert.ok(played.every((id) => !after.hand.includes(id) && !after.drawPile.includes(id)));
  assert.deepEqual(after.hand.slice(5), encounter.drawPile.slice(0, 3));
});

test("drawing stops when the pile is empty", () => {
  const run = createRun({ seed: "EMPTY" });
  const encounter = { ...run.encounter!, drawPile: ["x1"], hand: run.encounter!.hand.slice(0, 2) };
  const after = drawToHandSize(encounter);
  assert.equal(after.hand.length, 3);
  assert.equal(after.drawPile.length, 0);
});
