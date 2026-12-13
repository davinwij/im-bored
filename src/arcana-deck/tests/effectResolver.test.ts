import assert from "node:assert/strict";
import { test } from "node:test";
import { ARCANA } from "../data/arcana";
import { MODIFIERS } from "../data/modifiers";
import { RELICS } from "../data/relics";
import { ARCANA_EFFECTS, RUN_ARCANA } from "../engine/effects/arcanaEffects";
import { MODIFIER_EFFECTS } from "../engine/effects/cardModifiers";
import { RELIC_EFFECTS, RUN_RELICS } from "../engine/effects/relicEffects";
import { arcana, card, relics, score } from "./helpers";

test("enough content: 20+ modifiers, 20+ Arcana, 30+ relics", () => {
  assert.ok(Object.keys(MODIFIERS).length >= 20);
  assert.ok(Object.keys(ARCANA).length >= 20);
  assert.ok(Object.keys(RELICS).length >= 30);
  assert.ok(Object.values(ARCANA).filter((a) => !a.locked).length >= 20, "20 Arcana without unlocks");
  assert.ok(Object.values(RELICS).filter((r) => !r.locked).length >= 30, "30 relics without unlocks");
});

test("every relic, Arcana and modifier has an effect", () => {
  for (const id of Object.keys(RELICS)) assert.ok(RELIC_EFFECTS[id] || RUN_RELICS.includes(id), `relic ${id}`);
  for (const id of Object.keys(ARCANA)) assert.ok(ARCANA_EFFECTS[id] || RUN_ARCANA.includes(id), `arcana ${id}`);
  for (const id of Object.keys(MODIFIERS)) assert.ok(id in MODIFIER_EFFECTS, `modifier ${id}`);
  for (const id of Object.keys(RELIC_EFFECTS)) assert.ok(RELICS[id], `effect for unknown relic ${id}`);
});

test("Arcana run in slot order, then relics in order", () => {
  const result = score([card("K"), card("K", "wave")], { arcana: arcana("devil", "hierophant"), relics: relics("whetstone", "candle") });
  const sources = result.events.filter((e) => e.category === "arcana" || e.category === "relic").map((e) => e.source.id);
  assert.deepEqual(sources, ["devil", "hierophant", "whetstone", "candle"]);
});

test("additive effects before a factor are multiplied by it", () => {
  // Pair of kings: 40 points, Mult 2. Hierophant +30 points, Golden Ring ×1.2.
  const result = score([card("K"), card("K", "wave")], { arcana: arcana("hierophant"), relics: relics("golden-ring") });
  assert.equal(result.total, Math.floor(70 * 2 * 1.2));
});

test("Black Mirror and The Magician both retrigger the first card", () => {
  const first = card("K");
  const result = score([first, card("2", "wave")], { relics: relics("black-mirror"), arcana: arcana("magician") });
  assert.equal(result.events.filter((e) => e.category === "card" && e.source.id === first.id).length, 3);
});

test("Broken Clock doubles only the last card", () => {
  const result = score([card("5"), card("5", "wave")], { relics: relics("broken-clock") });
  assert.equal(result.points, 20 + 5 + 10);
});

test("conditions: Fool on the first hand, Chariot on the last, Tower every fourth", () => {
  const pair = () => [card("4"), card("4", "wave")];
  assert.equal(score(pair(), { arcana: arcana("fool"), state: { earlierHands: 0 } }).points, 28 + 40);
  assert.equal(score(pair(), { arcana: arcana("fool"), state: { earlierHands: 1 } }).points, 28);
  assert.equal(score(pair(), { arcana: arcana("chariot"), state: { handsLeft: 1 } }).mult, 2 + 6);
  assert.equal(score(pair(), { arcana: arcana("tower"), state: { runHands: 3 } }).factor, 3);
  assert.equal(score(pair(), { arcana: arcana("tower"), state: { runHands: 4 } }).factor, 1);
});

test("Death grows with its stacks", () => {
  const death = [{ id: "death", stacks: 2, used: false }];
  assert.equal(score([card("4")], { arcana: death }).mult, 1 + 6);
});

test("suit effects: Empress adds value, Sun Mult, charms points", () => {
  assert.equal(score([card("3", "nature")], { arcana: arcana("empress") }).points, 10 + 3 + 4);
  assert.equal(score([card("3", "flame")], { arcana: arcana("sun") }).mult, 1 + 2);
  assert.equal(score([card("3", "shadow")], { relics: relics("raven-feather") }).points, 10 + 3 + 4);
});

test("The Silence switches off modifiers, upgrades and the relics that read them", () => {
  const wild = card("9", "flame", { modifier: "wild", upgrade: "holographic" });
  const loud = score([wild], { relics: relics("prism-lens") });
  const quiet = score([wild], { relics: relics("prism-lens"), rules: { silence: true } });
  assert.ok(loud.mult > quiet.mult);
  assert.equal(quiet.mult, 1);
});

test("The Judge: only its suit scores, unless the card is Wild", () => {
  const result = score([card("K", "flame"), card("K", "wave"), card("Q", "wave", { modifier: "wild" })], { rules: { suitOnly: "flame" } });
  const scored = result.events.filter((e) => e.category === "card").length;
  assert.equal(scored, 2);
});

test("The Void halves combination Mult, rounded up, at least 1", () => {
  assert.equal(score([card("4"), card("4", "wave"), card("4", "nature")], { rules: { comboMult: 0.5 } }).mult, 2);
  assert.equal(score([card("4")], { rules: { comboMult: 0.5 } }).mult, 1);
});

test("Wheel of Fortune and Lucky Coin are luck, but repeatable with the same seed", () => {
  const hands = Array.from({ length: 30 }, (_, seed) => score([card("4")], { arcana: arcana("wheel"), seed }).factor);
  assert.ok(hands.includes(2) && hands.includes(1));
  const four = [card("4")];
  assert.deepEqual(score(four, { relics: relics("lucky-coin"), seed: 3 }), score(four, { relics: relics("lucky-coin"), seed: 3 }));
});
