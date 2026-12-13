import assert from "node:assert/strict";
import { test } from "node:test";
import type { Run } from "../types/run";
import { GameError } from "../engine/errors";
import {
  chooseReward, continueAfterClear, continueEndless, createRun, dailySeed, discardCards, invokeArcana, leaveShop, playHand, reorderHand, sortHand,
} from "../engine/progression/runManager";

const handOf = (run: Run) => run.encounter!.hand;

test("a new run: 52 cards, 10 coins, 4 hands, 3 discards, 8 cards in hand", () => {
  const run = createRun({ seed: "NEW" });
  assert.equal(run.deck.length, 52);
  assert.equal(run.coins, 10);
  assert.equal(run.encounter!.handsLeft, 4);
  assert.equal(run.encounter!.discardsLeft, 3);
  assert.equal(handOf(run).length, 8);
  assert.equal(run.encounter!.target, 100);
});

test("the same seed deals the same hands; Daily seeds are the date", () => {
  assert.deepEqual(handOf(createRun({ seed: "SAME" })), handOf(createRun({ seed: "SAME" })));
  const a = createRun({ mode: "daily", date: "2026-12-11" });
  const b = createRun({ mode: "daily", date: "2026-12-11", unlocked: { relics: ["ouroboros"], arcana: ["world"] } });
  assert.equal(a.seed, dailySeed("2026-12-11"));
  assert.deepEqual(handOf(a), handOf(b));
  assert.deepEqual(a.pool, b.pool, "Daily runs ignore unlocks");
  assert.ok(a.daily?.omen);
});

test("playing a hand scores it, uses a hand and refills", () => {
  const run = createRun({ seed: "PLAY" });
  const ids = handOf(run).slice(0, 2);
  const { run: after, result } = playHand(run, ids);
  assert.equal(after.encounter!.score, result.total);
  assert.equal(after.encounter!.handsLeft, 3);
  assert.equal(handOf(after).length, 8);
  assert.ok(ids.every((id) => !handOf(after).includes(id)));
  assert.equal(after.stats.handsPlayed, 1);
});

test("invalid plays are refused and change nothing", () => {
  const run = createRun({ seed: "BAD" });
  assert.throws(() => playHand(run, []), GameError);
  assert.throws(() => playHand(run, handOf(run).slice(0, 6)), /at most 5/);
  assert.throws(() => playHand(run, ["nope"]), /not in your hand/);
  const id = handOf(run)[0];
  assert.throws(() => playHand(run, [id, id]), /twice/);
});

test("discards use a discard and stop at zero", () => {
  let run = createRun({ seed: "DISCARD" });
  for (let i = 0; i < 3; i++) run = discardCards(run, handOf(run).slice(0, 5));
  assert.equal(run.encounter!.discardsLeft, 0);
  assert.equal(handOf(run).length, 8);
  assert.throws(() => discardCards(run, handOf(run).slice(0, 1)), /No discards/);
});

test("the Glass Heart breaks on the first discard", () => {
  const run = { ...createRun({ seed: "GLASS" }), relics: [{ id: "glass-heart" }] };
  const after = discardCards(run, handOf(run).slice(0, 1));
  assert.equal(after.relics.length, 0);
  assert.equal(after.notices.length, 1);
});

/** Plays the four highest-value cards every hand. */
function playOut(run: Run): Run {
  while (run.phase === "encounter") run = playHand(run, handOf(run).slice(0, 1)).run;
  return run;
}

test("reaching the target clears the encounter and pays coins", () => {
  let run = createRun({ seed: "WIN" });
  run = { ...run, encounter: { ...run.encounter!, target: 1 } };
  run = playHand(run, handOf(run).slice(0, 1)).run;
  assert.equal(run.phase, "cleared");
  assert.ok(run.clear!.total >= 4 + 3);
  assert.equal(run.coins, 10 + run.clear!.total + 0);
  run = continueAfterClear(run);
  assert.equal(run.phase, "shop");
  run = leaveShop(run);
  assert.equal(run.phase, "encounter");
  assert.equal(run.encounterIndex, 1);
  assert.equal(run.encounter!.target, 150);
});

test("running out of hands below the target loses the run", () => {
  let run = createRun({ seed: "LOSE" });
  run = { ...run, encounter: { ...run.encounter!, target: 1e9 } };
  run = playOut(run);
  assert.equal(run.phase, "defeat");
  assert.throws(() => playHand(run, handOf(run).slice(0, 1)), /No encounter/);
});

test("the Phoenix Feather burns for one more hand instead of a loss", () => {
  let run = { ...createRun({ seed: "PHOENIX" }), relics: [{ id: "phoenix-feather" }] };
  run = { ...run, encounter: { ...run.encounter!, target: 1e9, handsLeft: 1 } };
  run = playHand(run, handOf(run).slice(0, 1)).run;
  assert.equal(run.phase, "encounter");
  assert.equal(run.encounter!.handsLeft, 1);
  assert.equal(run.relics.length, 0);
  run = playHand(run, handOf(run).slice(0, 1)).run;
  assert.equal(run.phase, "defeat");
});

test("bosses offer a relic reward; skipping pays coins", () => {
  let run = createRun({ seed: "BOSS" });
  run = { ...run, encounterIndex: 3, phase: "cleared", encounter: { ...run.encounter!, kind: "boss" } };
  run = continueAfterClear(run);
  assert.equal(run.phase, "reward");
  assert.equal(run.reward!.relics.length, 3);
  const took = chooseReward(run, run.reward!.relics[0]);
  assert.equal(took.relics.length, 1);
  assert.equal(took.phase, "shop");
  assert.equal(chooseReward(run, null).coins, run.coins + 4);
  assert.throws(() => chooseReward(run, "not-offered"), /isn't offered/);
});

test("clearing the final boss wins; a won run can go on into Endless", () => {
  let run = createRun({ seed: "FINAL" });
  run = { ...run, encounterIndex: 11, phase: "cleared", encounter: { ...run.encounter!, kind: "boss" } };
  run = continueAfterClear(run);
  assert.equal(run.phase, "victory");
  run = continueEndless(run);
  assert.equal(run.mode, "endless");
  run = leaveShop(run);
  assert.equal(run.encounterIndex, 12);
  assert.ok(run.encounter!.target > 5000);
});

test("Invoke abilities work once per encounter", () => {
  let run = { ...createRun({ seed: "INVOKE" }), arcana: [{ id: "hanged", stacks: 0, used: false }] };
  run = invokeArcana(run, 0);
  assert.equal(run.encounter!.discardsLeft, 5);
  assert.throws(() => invokeArcana(run, 0), /already invoked/);
});

test("Death destroys the selected card forever and grows", () => {
  let run = { ...createRun({ seed: "DEATH" }), arcana: [{ id: "death", stacks: 0, used: false }] };
  const victim = handOf(run)[0];
  assert.throws(() => invokeArcana(run, 0, []), /Select one card/);
  run = invokeArcana(run, 0, [victim]);
  assert.equal(run.deck.length, 51);
  assert.ok(!run.deck.some((c) => c.id === victim));
  assert.equal(run.arcana[0].stacks, 1);
  assert.equal(handOf(run).length, 8);
});

test("sorting and reordering keep the same cards", () => {
  const run = createRun({ seed: "SORT" });
  for (const mode of ["rank", "suit", "value", "drawn"] as const) {
    assert.deepEqual([...handOf(sortHand(run, mode))].sort(), [...handOf(run)].sort());
  }
  assert.deepEqual(handOf(sortHand(sortHand(run, "rank"), "drawn")), handOf(run));
  const reversed = [...handOf(run)].reverse();
  assert.deepEqual(handOf(reorderHand(run, reversed)), reversed);
  assert.deepEqual(handOf(reorderHand(run, ["x"])), handOf(run), "a bad order is ignored");
});

test("the Collector boss refuses hands of fewer than four cards", () => {
  const run = createRun({ seed: "COLLECT" });
  const boss = { ...run, encounter: { ...run.encounter!, rules: { ...run.encounter!.rules, minCards: 4 } } };
  assert.throws(() => playHand(boss, handOf(boss).slice(0, 3)), /at least 4/);
  assert.doesNotThrow(() => playHand(boss, handOf(boss).slice(0, 4)));
});

test("card ids stay unique across a run", () => {
  const run = createRun({ seed: "IDS" });
  assert.equal(new Set(run.deck.map((c) => c.id)).size, run.deck.length);
});
