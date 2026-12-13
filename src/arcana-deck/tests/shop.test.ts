import assert from "node:assert/strict";
import { test } from "node:test";
import type { Run } from "../types/run";
import { GameError } from "../engine/errors";
import { createRun, MIN_DECK } from "../engine/progression/runManager";
import { buyItem, removeCard, rerollShop, sellArcana, sellRelic } from "../engine/shop/purchaseManager";
import { generateShop, priceFor } from "../engine/shop/shopGenerator";

function shopRun(coins = 100): Run {
  const run = createRun({ seed: "SHOP" });
  return { ...run, phase: "shop", coins, shop: generateShop(run, 0) };
}

const itemOf = (run: Run, kind: string) => run.shop!.items.find((i) => i.kind === kind && !i.sold)!;

test("a shop has relics, an Arcana, cards, a modifier and an upgrade", () => {
  const kinds = shopRun().shop!.items.map((i) => i.kind);
  assert.deepEqual(kinds, ["relic", "relic", "arcana", "card", "card", "modifier", "upgrade"]);
});

test("the same seed and reroll count give the same shop", () => {
  const run = shopRun();
  assert.deepEqual(generateShop(run, 2), generateShop(run, 2));
  assert.notDeepEqual(generateShop(run, 0).items, generateShop(run, 1).items);
});

test("buying a relic takes coins, adds it and marks it sold", () => {
  const run = shopRun();
  const item = itemOf(run, "relic");
  const after = buyItem(run, item.key);
  assert.equal(after.coins, run.coins - item.price);
  assert.ok(after.relics.some((r) => r.id === item.id));
  assert.throws(() => buyItem(after, item.key), GameError, "can't buy twice");
});

test("no purchase without enough coins, and coins never go negative", () => {
  const run = shopRun(0);
  for (const item of run.shop!.items) {
    if (item.kind === "modifier" || item.kind === "upgrade") continue;
    assert.throws(() => buyItem(run, item.key), /Not enough coins/);
  }
  assert.throws(() => rerollShop(run), /Not enough coins/);
  assert.throws(() => removeCard({ ...run, coins: 1 }, run.deck[0].id), /Not enough coins/);
});

test("bought cards join the deck with a new unique id", () => {
  const run = shopRun();
  const item = itemOf(run, "card");
  const after = buyItem(run, item.key);
  assert.equal(after.deck.length, 53);
  assert.equal(new Set(after.deck.map((c) => c.id)).size, 53);
  assert.equal(after.nextCardId, run.nextCardId + 1);
});

test("modifiers and upgrades need a card from the deck", () => {
  const run = shopRun();
  const modifier = itemOf(run, "modifier");
  assert.throws(() => buyItem(run, modifier.key), /Choose a card/);
  const target = run.deck[5];
  const after = buyItem(run, modifier.key, target.id);
  assert.equal(after.deck.find((c) => c.id === target.id)!.modifier, modifier.id);
});

test("polishing stops at level 5", () => {
  let run = shopRun(500);
  const target = run.deck[0];
  run = { ...run, deck: run.deck.map((c) => (c.id === target.id ? { ...c, level: 5 } : c)) };
  run.shop!.items.push({ key: "p", kind: "upgrade", id: "polished", price: 3, sold: false });
  assert.throws(() => buyItem(run, "p", target.id), /already polished/);
});

test("slot limits: three Arcana, eight relics", () => {
  const run = shopRun();
  const full = { ...run, arcana: ["fool", "sun", "moon"].map((id) => ({ id, stacks: 0, used: false })) };
  assert.throws(() => buyItem(full, itemOf(run, "arcana").key), /slots are full/);
  const heavy = { ...run, relics: Array.from({ length: 8 }, (_, i) => ({ id: `x${i}` })) };
  assert.throws(() => buyItem(heavy, itemOf(run, "relic").key), /8 relics/);
});

test("selling returns half the price", () => {
  const run = { ...shopRun(0), relics: [{ id: "golden-ring" }], arcana: [{ id: "devil", stacks: 0, used: false }] };
  assert.equal(sellRelic(run, 0).coins, 2);
  assert.equal(sellArcana(run, 0).coins, 4);
});

test("removing a card costs more each time and stops at the minimum deck", () => {
  let run = shopRun();
  run = removeCard(run, run.deck[0].id);
  assert.equal(run.deck.length, 51);
  assert.equal(run.coins, 96);
  run = removeCard(run, run.deck[0].id);
  assert.equal(run.coins, 91);
  const small = { ...run, deck: run.deck.slice(0, MIN_DECK) };
  assert.throws(() => removeCard(small, small.deck[0].id), /can't go below/);
});

test("rerolls cost 2, then 3, and replace the stock", () => {
  let run = shopRun(10);
  run = rerollShop(run);
  assert.equal(run.coins, 8);
  run = rerollShop(run);
  assert.equal(run.coins, 5);
  assert.equal(run.shop!.rerolls, 2);
});

test("the Merchant's Scale takes 1 off every price, never below 1", () => {
  const run = { ...shopRun(), relics: [{ id: "merchant-scale" }] };
  assert.equal(priceFor(run, 5), 4);
  assert.equal(priceFor(run, 1), 1);
});

test("purchases outside the shop are refused", () => {
  const run = createRun({ seed: "CLOSED" });
  assert.throws(() => rerollShop(run), /closed/);
});
