import assert from "node:assert/strict";
import { test } from "node:test";
import { finalScore } from "../engine/scoring/scoreCalculator";
import { DEFAULT_SCORING } from "../data/combinations";
import { arcana, card, relics, score } from "./helpers";

const waveRun = () => ["3", "4", "5", "6", "7"].map((r) => card(r as "3", "wave"));

test("a pair: base and Mult, members at full value, loose cards at half", () => {
  const result = score([card("K"), card("K", "wave"), card("2", "nature")]);
  assert.equal(result.combo, "pair");
  assert.equal(result.points, 20 + 10 + 10 + 1);
  assert.equal(result.mult, 2);
  assert.equal(result.total, 82);
});

test("the spec's example: 3 to 7 of Wave is a Perfect Five", () => {
  const result = score(waveRun());
  assert.equal(result.combo, "perfect-five");
  assert.equal(result.total, (100 + 25) * 6);
  assert.equal(score(waveRun(), { relics: relics("golden-ring") }).total, Math.floor(125 * 6 * 1.2));
});

test("events run in a fixed order and their totals add up to the result", () => {
  const result = score([card("Q", "flame", { modifier: "ember" }), card("Q", "wave")], { relics: relics("candle"), arcana: arcana("sun") });
  const order = result.events.map((e) => e.category);
  assert.deepEqual(order, ["base", "card", "modifier", "arcana", "card", "relic"]);
  const last = result.events.at(-1)!.totals;
  assert.equal(finalScore(last.points, last.mult, last.factor), result.total);
});

test("scoring is deterministic for the same seed, even with Chaos", () => {
  const cards = [card("5", "flame", { modifier: "chaos" }), card("5", "wave", { modifier: "chaos" })];
  assert.deepEqual(score(cards, { seed: 9 }), score(cards, { seed: 9 }));
});

test("modifiers stack in order: points and Mult add, factors multiply", () => {
  const a = card("9", "flame", { modifier: "double", upgrade: "foil" });
  const b = card("9", "wave", { modifier: "keystone", upgrade: "holographic" });
  const result = score([a, b]);
  // Base 20 + 18 (Double) + 9 = 47 points. Mult 2 + 1 (Holographic). Factor 1.2 × 1.5.
  assert.equal(result.points, 47);
  assert.equal(result.mult, 3);
  assert.ok(Math.abs(result.factor - 1.8) < 1e-9);
  assert.equal(result.total, Math.floor(47 * 3 * 1.8));
});

test("polished levels add 5 each, Bloom's growth is added and reported", () => {
  const polished = card("2", "flame", { level: 2, bonus: 4 });
  assert.equal(score([polished]).points, 10 + 2 + 10 + 4);
  const bloom = card("8", "nature", { modifier: "bloom" });
  assert.deepEqual(score([bloom]).grown, { [bloom.id]: 2 });
});

test("Phantom scores twice; the Echo Chamber adds one more", () => {
  const ghost = card("6", "shadow", { modifier: "phantom" });
  const triggers = (r: ReturnType<typeof score>) => r.events.filter((e) => e.category === "card").length;
  assert.equal(triggers(score([ghost])), 2);
  assert.equal(triggers(score([ghost], { relics: relics("echo-chamber") })), 3);
});

test("Echo makes the card before it score again; first-card Echo does nothing", () => {
  const first = card("K", "flame");
  const echo = card("3", "wave", { modifier: "echo" });
  const result = score([first, echo]);
  const firstScored = result.events.filter((e) => e.category === "card" && e.source.id === first.id).length;
  assert.equal(firstScored, 2);
  assert.equal(score([echo, first]).events.filter((e) => e.source.id === echo.id && e.category === "card").length, 1);
});

test("two Echo cards in a row don't echo each other forever", () => {
  const cards = [card("4"), card("5", "wave", { modifier: "echo" }), card("6", "nature", { modifier: "echo" })];
  const result = score(cards);
  assert.ok(result.events.length < 40);
  assert.ok(Number.isFinite(result.total));
});

test("no card scores more than the trigger cap, however many retriggers stack", () => {
  const ghost = card("A", "flame", { modifier: "phantom" });
  const result = score([ghost], {
    relics: relics("black-mirror", "ouroboros", "echo-chamber"),
    arcana: arcana("magician"),
    rules: { retriggerAll: 3 },
  });
  assert.equal(result.events.filter((e) => e.category === "card").length, DEFAULT_SCORING.maxTriggers);
});

test("Mirror copies the card before it, never another Mirror", () => {
  const ember = card("2", "flame", { modifier: "ember" });
  const mirror = card("3", "wave", { modifier: "mirror" });
  assert.equal(score([ember, mirror]).events.filter((e) => e.label === "Ember").length, 2);
  const twoMirrors = score([card("2", "flame", { modifier: "mirror" }), card("3", "wave", { modifier: "mirror" })]);
  assert.equal(twoMirrors.events.filter((e) => e.category === "modifier").length, 0);
});

test("held cards: Anchor and Lantern work only while kept in hand", () => {
  const anchor = card("5", "flame", { modifier: "anchor" });
  const held = score([card("K")], { held: [anchor, card("2", "wave", { modifier: "lantern" })] });
  assert.equal(held.mult, 1 + 3);
  assert.equal(held.points, 10 + 10 + 15);
  assert.equal(score([anchor]).mult, 1);
});

test("the overlap rule decides whether extra combinations add points", () => {
  const cards = () => [card("7"), card("7"), card("2"), card("9"), card("K")];
  const bonus = score(cards());
  const best = score(cards(), { config: { ...DEFAULT_SCORING, overlap: "best" } });
  assert.equal(bonus.points - best.points, 20);
});

test("Thorn can cost coins; Golden pays them; The Miser stops coins", () => {
  assert.equal(score([card("4", "flame", { modifier: "thorn" })]).coins, -1);
  assert.equal(score([card("4", "flame", { upgrade: "golden" })]).coins, 1);
  assert.equal(score([card("4", "flame", { upgrade: "golden" })], { rules: { noCoins: true } }).coins, 0);
});

test("a played hand needs a card", () => {
  assert.throws(() => score([]));
});

test("scores stay finite and capped", () => {
  assert.equal(finalScore(1e12, 1e6, 1e6), 1e15);
  assert.equal(finalScore(10, 0, 1), 10, "Mult never drops below 1");
});
