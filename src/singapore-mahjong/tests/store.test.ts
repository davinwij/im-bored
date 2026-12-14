import "../../store/testStorage";
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { HUMAN, useMahjongGame } from "../store/gameStore";
import { useMahjongProfile } from "../store/profileStore";
import { useMahjongSettings } from "../store/settingsStore";
import type { Action } from "../types/mahjong";

const game = () => useMahjongGame.getState();

/** Plays until the round ends, taking the first sensible move for the player. */
function playOut() {
  for (let i = 0; i < 1500 && !game().view!.result; i++) {
    if (game().waiting !== null) {
      game().step();
      continue;
    }
    const legal = game().view!.legal;
    const action = legal.find((a) => a.type === "win") ?? legal.find((a) => a.type === "pass") ?? legal.find((a) => a.type === "discard");
    assert.ok(action, "the table is stuck");
    assert.ok(game().act(action));
  }
  assert.ok(game().view!.result, "the round did not end");
}

beforeEach(() => {
  game().leave();
  useMahjongProfile.getState().reset();
  useMahjongSettings.getState().change({ level: 1, tournamentRounds: 4 });
});

test("a quick match deals the player in and records the result", () => {
  game().start("quick", 42);
  assert.equal(game().view!.seat, HUMAN);
  assert.equal(game().view!.hand.length, 13);
  playOut();
  assert.equal(game().match!.finished, true);
  assert.equal(useMahjongProfile.getState().stats.matches, 1);
});

test("the store never publishes the other hands or the wall", () => {
  game().start("quick", 3);
  const json = JSON.stringify(useMahjongGame.getState());
  assert.ok(!json.includes('"wall":'));
  for (const player of game().view!.players) assert.ok(!("hand" in player));
});

test("illegal and out-of-turn moves are ignored", () => {
  game().start("quick", 8);
  const before = game().view;
  assert.equal(game().act({ type: "discard", tile: game().view!.hand[0] }), false);
  assert.equal(game().act({ type: "win" } as Action), false);
  assert.equal(game().view, before);
});

test("choosing a discard moves the tile to the table and hands on the turn", () => {
  game().start("quick", 21);
  while (game().waiting !== null) game().step();
  const legal = game().view!.legal;
  const discard = legal.find((a) => a.type === "discard");
  if (!discard || discard.type !== "discard") return;
  assert.ok(game().act(discard));
  assert.ok(!game().view!.hand.includes(discard.tile));
});

test("a tournament runs its rounds, keeps score and counts once", () => {
  game().start("tournament", 5);
  for (let r = 0; r < 4; r++) {
    playOut();
    assert.equal(game().match!.played, r + 1);
    game().nextRound(100 + r);
  }
  assert.equal(game().match!.finished, true);
  assert.equal(game().match!.scores.reduce((a, b) => a + b, 0), 0);
  const stats = useMahjongProfile.getState().stats;
  assert.equal(stats.matches, 1);
  assert.equal(stats.tournaments, 1);
});

test("restarting deals a fresh round with clean scores", () => {
  game().start("quick", 1);
  playOut();
  game().start("quick", 2);
  assert.equal(game().view!.result, null);
  assert.deepEqual(game().match!.scores, [0, 0, 0, 0]);
});

test("practice uses an easy AI and is never recorded", () => {
  useMahjongSettings.getState().change({ level: 6 });
  game().start("practice", 4);
  assert.equal(game().level, 2);
  playOut();
  assert.equal(game().match!.finished, false);
  assert.equal(useMahjongProfile.getState().stats.matches, 0);
  game().nextRound(5);
  assert.equal(game().view!.result, null);
});

test("bad saved settings are cleaned", async () => {
  window.localStorage.setItem("singapore-mahjong:settings", JSON.stringify({ state: { level: 9, aiSpeed: "warp", ruleset: { maxTai: 0 } }, version: 0 }));
  await useMahjongSettings.persist.rehydrate();
  const s = useMahjongSettings.getState();
  assert.equal(s.level, 1);
  assert.equal(s.aiSpeed, "normal");
  assert.equal(s.ruleset.maxTai, 1);
});
