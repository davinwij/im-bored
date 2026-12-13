import assert from "node:assert/strict";
import { test } from "node:test";
import { ACT_TARGETS } from "../data/encounters";
import { BOSSES } from "../data/bosses";
import { actBosses, bossesFor } from "../engine/progression/bossGenerator";
import { baseTarget, encounterLimits, encounterRules, encounterSpec, niceRound } from "../engine/progression/encounterGenerator";

test("three Acts of three normal encounters and a boss, with rising targets", () => {
  const specs = Array.from({ length: 12 }, (_, i) => encounterSpec("SEED", i));
  assert.deepEqual(
    specs.map((s) => s.kind),
    ["normal", "normal", "normal", "boss", "normal", "normal", "normal", "boss", "normal", "normal", "normal", "boss"],
  );
  assert.deepEqual(specs.map((s) => s.act), [1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3]);
  for (let i = 1; i < 12; i++) assert.ok(baseTarget(i) > baseTarget(i - 1));
  assert.deepEqual(Array.from({ length: 12 }, (_, i) => baseTarget(i)), ACT_TARGETS);
});

test("Endless targets keep growing", () => {
  assert.ok(baseTarget(12) > baseTarget(11));
  assert.ok(baseTarget(20) > baseTarget(19) * 1.4);
  assert.equal(niceRound(7750), 7800);
});

test("act bosses come from their Act's pool and never repeat", () => {
  for (const seed of ["A", "B", "C", "D", "E", "F"]) {
    const bosses = actBosses(seed);
    assert.equal(new Set(bosses).size, 3);
    bosses.forEach((id, act) => assert.ok(BOSSES[id].acts.includes(act + 1)));
  }
  assert.equal(bossesFor("A", 15).length, 2, "Endless bosses bring two rules");
});

test("the same seed always builds the same encounters", () => {
  for (let i = 0; i < 16; i++) assert.deepEqual(encounterSpec("SAME", i), encounterSpec("SAME", i));
});

test("Act 1 normal encounters have no omen; a Daily omen is on every encounter", () => {
  for (let i = 0; i < 3; i++) assert.equal(encounterSpec("X", i).omen, undefined);
  for (let i = 0; i < 12; i++) assert.equal(encounterSpec("X", i, "flood").omen, "flood");
});

test("boss conditions change the rules and limits", () => {
  const base = { index: 3, act: 1, slot: 3, kind: "boss" as const, target: 350 };
  const none = { relics: [], arcana: [] };
  assert.equal(encounterLimits(none, { ...base, bosses: ["tyrant"] }).discards, 0);
  assert.equal(encounterLimits(none, { ...base, bosses: ["hourglass"] }).hands, 2);
  assert.equal(encounterRules({ ...base, bosses: ["collector"] }).minCards, 4);
  assert.equal(encounterRules({ ...base, bosses: ["silence"] }).silence, true);
  assert.equal(encounterRules({ ...base, bosses: ["judge"], judgeSuit: "wave" }).suitOnly, "wave");
});

test("relics and Arcana change hands, discards and hand size", () => {
  const spec = encounterSpec("L", 0);
  const limits = encounterLimits({ relics: [{ id: "hourglass" }, { id: "satchel" }, { id: "blood-contract" }], arcana: [{ id: "devil", stacks: 0, used: false }] }, spec);
  assert.deepEqual(limits, { hands: 5, discards: 1, handSize: 9 });
});

test("The Mirror raises its target by half", () => {
  const seed = Array.from({ length: 200 }, (_, i) => `M${i}`).find((s) => actBosses(s)[2] === "mirror")!;
  assert.equal(encounterSpec(seed, 11).target, 7500);
});
