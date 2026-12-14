import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_RULESET } from "../data/ruleset";
import { isBonus, kindOf } from "../data/tiles";
import { findProblems } from "../engine/rules/invariants";
import {
  IllegalActionError,
  applyAction,
  createRound,
  legalActions,
  playerView,
  seatWind,
  wallLeft,
} from "../engine/rules/rulesEngine";
import type { Action, RoundState, Seat } from "../types/mahjong";
import { kinds, stacked, tiles } from "./helpers";

const fresh = (seed = 7, dealer: Seat = 0) => createRound({ ruleset: DEFAULT_RULESET, seed, dealer, roundWind: 0 });
const has = (s: RoundState, seat: Seat, type: Action["type"]) => legalActions(s, seat).some((a) => a.type === type);
const act = (s: RoundState, seat: Seat, type: Action["type"]) => {
  const action = legalActions(s, seat).find((a) => a.type === type);
  assert.ok(action, `seat ${seat} cannot ${type}`);
  return applyAction(s, seat, action);
};
/** Discards the first tile of this kind. */
const throwKind = (s: RoundState, seat: Seat, text: string) => {
  const tile = s.players[seat].hand.find((t) => kindOf(t) === kinds(text)[0]);
  assert.ok(tile !== undefined, `seat ${seat} has no ${text}`);
  return applyAction(s, seat, { type: "discard", tile });
};
/** Passes for every seat still to answer a claim, except `keep`. */
const passOthers = (s: RoundState, keep: Seat) => {
  for (const seat of [0, 1, 2, 3] as Seat[]) if (seat !== keep && s.phase === "claim" && has(s, seat, "pass")) s = act(s, seat, "pass");
  return s;
};
const valid = (s: RoundState) => assert.deepEqual(findProblems(s), []);

test("a deal gives 14 tiles to the dealer, 13 to the others, and no bonus tiles in hand", () => {
  for (let seed = 0; seed < 200; seed++) {
    const dealer = (seed % 4) as Seat;
    const s = fresh(seed, dealer);
    valid(s);
    s.players.forEach((p, i) => assert.equal(p.hand.length, i === dealer ? 14 : 13));
    const flowers = s.players.reduce((n, p) => n + p.flowers.length, 0);
    assert.equal(s.wall.length, 144 - 53 - flowers);
    assert.ok(s.players.every((p) => !p.hand.some(isBonus)));
    assert.equal(s.turn, dealer);
  }
});

test("the same seed deals the same round", () => {
  assert.deepEqual(fresh(99).wall, fresh(99).wall);
  assert.notDeepEqual(fresh(99).wall, fresh(100).wall);
});

test("animals make a 148-tile set", () => {
  const s = createRound({ ruleset: { ...DEFAULT_RULESET, animals: true }, seed: 3, dealer: 0, roundWind: 0 });
  valid(s);
});

test("seat winds follow the dealer", () => {
  assert.deepEqual([0, 1, 2, 3].map((s) => seatWind(s as Seat, 0)), [0, 1, 2, 3]);
  assert.equal(seatWind(1, 1), 0);
  assert.equal(seatWind(0, 1), 3);
});

test("discard, then the next seat draws; nobody acts out of turn", () => {
  let s = stacked({ hands: { 0: "147m 258p 369s ESWNR" }, ruleset: { minTai: 1 } });
  assert.deepEqual([1, 2, 3].map((i) => legalActions(s, i as Seat).length), [0, 0, 0]);
  assert.throws(() => applyAction(s, 1, { type: "draw" }), IllegalActionError);
  assert.throws(() => applyAction(s, 0, { type: "draw" }), IllegalActionError);
  assert.throws(() => applyAction(s, 0, { type: "discard", tile: s.players[1].hand[0] }), IllegalActionError);
  s = throwKind(s, 0, "R");
  s = passOthers(s, 0);
  assert.equal(s.phase, "draw");
  assert.equal(s.turn, 1);
  const before = s.wall.length;
  s = act(s, 1, "draw");
  assert.equal(s.players[1].hand.length, 14);
  assert.ok(s.wall.length < before);
  valid(s);
});

test("applying an action leaves the old state untouched", () => {
  const s = fresh();
  const copy = structuredClone(s);
  applyAction(s, 0, legalActions(s, 0).find((a) => a.type === "discard")!);
  assert.deepEqual(s, copy);
});

test("chow is only offered to the next seat", () => {
  let s = stacked({ hands: { 0: "5m 147p 258s ESWNRGB", 1: "46m 123789p 45s 999p", 2: "46m 2468p 2468s EEG" } });
  s = throwKind(s, 0, "5m");
  assert.ok(has(s, 1, "chow"));
  assert.ok(!has(s, 2, "chow"));
  s = act(s, 1, "chow");
  s = passOthers(s, 1);
  assert.equal(s.turn, 1);
  assert.equal(s.players[1].melds[0].type, "chow");
  assert.equal(s.players[0].discards.length, 0);
  assert.equal(s.players[0].river.length, 1);
  assert.ok(!has(s, 1, "win"), "no self-draw win after a claim");
  valid(s);
});

test("pong beats chow, and the claimer discards next", () => {
  let s = stacked({ hands: { 0: "5m 147p 258s ESWNRGB", 1: "46m 123789p 45s 999p", 2: "55m 2468p 2468s EEG" } });
  s = throwKind(s, 0, "5m");
  s = act(s, 1, "chow");
  s = act(s, 2, "pong");
  s = passOthers(s, 2);
  assert.equal(s.turn, 2);
  assert.equal(s.players[2].melds[0].type, "pong");
  assert.equal(s.players[1].melds.length, 0);
  assert.equal(s.phase, "discard");
  valid(s);
});

test("an exposed kong draws a replacement from the back", () => {
  let s = stacked({ hands: { 0: "5m 147p 258s ESWNRGB", 2: "555m 2468p 2468s EE" }, back: "9s" });
  s = throwKind(s, 0, "5m");
  s = act(s, 2, "kong");
  s = passOthers(s, 2);
  assert.equal(s.players[2].melds[0].tiles.length, 4);
  assert.equal(kindOf(s.drawn!), kinds("9s")[0]);
  assert.equal(s.onReplacement, true);
  assert.equal(s.players[2].hand.length, 11);
  valid(s);
});

test("a concealed kong is hidden from the others until the round ends", () => {
  let s = stacked({ hands: { 0: "1111m 147p 258s ESWN" } });
  s = act(s, 0, "concealedKong");
  assert.equal(s.players[0].melds[0].concealed, true);
  assert.equal(playerView(s, 1).players[0].melds[0].tiles.length, 0);
  assert.equal(playerView(s, 0).players[0].melds[0].tiles.length, 4);
  valid(s);
});

test("a pong can be upgraded, and the upgrade can be robbed", () => {
  let s = stacked({
    hands: { 0: "5m 147p 258s ESWNRGB", 2: "55m 2468p 2468s EEG", 3: "46m 123p 456p 789s 99s" },
    front: "1s 2s 3s 5m",
    ruleset: { minTai: 1 },
  });
  s = throwKind(s, 0, "5m");
  s = act(s, 2, "pong");
  s = passOthers(s, 2);
  s = throwKind(s, 2, "G");
  s = passOthers(s, 2);
  // Round the table until seat 2 holds the fourth 5m.
  for (const seat of [3, 0, 1] as Seat[]) {
    s = act(s, seat, "draw");
    s = applyAction(s, seat, { type: "discard", tile: s.drawn! });
    s = passOthers(s, 2);
    if (s.claim) s = passOthers(s, seat);
  }
  s = act(s, 2, "draw");
  assert.ok(has(s, 2, "addKong"));
  s = act(s, 2, "addKong");
  assert.equal(s.claim?.kind, "robKong");
  assert.ok(has(s, 3, "win"));
  const robbed = act(s, 3, "win");
  assert.equal(robbed.result?.type, "win");
  assert.equal(robbed.players[2].melds[0].type, "pong");
  valid(robbed);
  const passed = act(s, 3, "pass");
  assert.equal(passed.players[2].melds[0].type, "kong");
  valid(passed);
});

test("self-draw and discard wins", () => {
  let s = stacked({ hands: { 0: "123m 456m 789m 123p 55s" } });
  assert.ok(has(s, 0, "win"));
  s = act(s, 0, "win");
  assert.equal(s.result?.type, "win");
  valid(s);

  s = stacked({ hands: { 0: "7s 147p 258m ESWNRGB", 2: "123m 456m 789p RRR 7s" } });
  s = throwKind(s, 0, "7s");
  s = act(s, 2, "win");
  s = passOthers(s, 2);
  assert.ok(s.result?.type === "win");
  assert.equal(s.result.winners[0].from, 0);
  assert.equal(s.players[0].discards.length, 0);
  valid(s);
});

test("a hand that is not complete cannot declare a win", () => {
  const s = stacked({ hands: { 0: "123m 456m 789m 123p 59s" } });
  assert.ok(!has(s, 0, "win"));
  assert.throws(() => applyAction(s, 0, { type: "win" }), IllegalActionError);
});

test("a win below the minimum Tai is not offered", () => {
  const drawn = (minTai: number) => {
    let s = stacked({ hands: { 1: "123m 456m 789m 123p 5s" }, front: "5s", ruleset: { minTai } });
    s = applyAction(s, 0, legalActions(s, 0).find((a) => a.type === "discard")!);
    s = passOthers(s, 0);
    return act(s, 1, "draw");
  };
  assert.ok(has(drawn(2), 1, "win"));
  assert.ok(!has(drawn(3), 1, "win"));
  // A winning dealt hand is a limit hand.
  assert.ok(has(stacked({ hands: { 0: "123m 456m 789m 123p 55s" }, ruleset: { minTai: 5 } }), 0, "win"));
});

test("head bump gives the win to the seat closest after the discarder; 'all' pays both", () => {
  const setup = {
    hands: { 0: "7s 147p 258m ESWNRGB", 1: "123m 456m 789p RRR 7s", 3: "123s 456s 123p GGG 7s" },
  } as const;
  for (const multipleWinners of ["headBump", "all"] as const) {
    let s = stacked({ ...setup, ruleset: { multipleWinners } });
    s = throwKind(s, 0, "7s");
    s = act(s, 3, "win");
    s = act(s, 1, "win");
    s = passOthers(s, 1);
    assert.ok(s.result?.type === "win");
    assert.deepEqual(s.result.winners.map((w) => w.seat), multipleWinners === "all" ? [1, 3] : [1]);
    valid(s);
  }
});

test("passing on a win locks discard wins until the next draw", () => {
  let s = stacked({ hands: { 0: "7s7s 147p 258m ESWNRG", 2: "123m 456m 789p RRR 7s" } });
  s = throwKind(s, 0, "7s");
  s = act(s, 2, "pass");
  s = passOthers(s, 2);
  assert.equal(s.passedWin[2], true);
  s = act(s, 1, "draw");
  s = applyAction(s, 1, { type: "discard", tile: s.drawn! });
  s = passOthers(s, 1);
  s = act(s, 2, "draw");
  assert.equal(s.passedWin[2], false);
});

test("flowers are exposed and replaced, on the deal and on a draw", () => {
  let s = stacked({ hands: { 0: "f1 147m 258p 369s ESWN", 1: "147m 258p 369s ESWN" }, back: "9m", front: "f2 8p" });
  assert.equal(s.players[0].flowers.length, 1);
  assert.equal(s.players[0].hand.length, 14);
  assert.ok(s.players[0].hand.some((t) => kindOf(t) === kinds("9m")[0]));
  s = applyAction(s, 0, legalActions(s, 0).find((a) => a.type === "discard")!);
  s = passOthers(s, 0);
  if (s.turn === 1 && s.phase === "draw") {
    s = act(s, 1, "draw");
    assert.equal(s.players[1].flowers.length, 1);
    assert.equal(s.players[1].hand.length, 14);
    assert.equal(s.onReplacement, true);
  }
  valid(s);
});

test("the round is drawn when only the dead wall is left", () => {
  let s = fresh(11);
  let steps = 0;
  while (s.phase !== "over" && steps++ < 1000) {
    if (s.phase === "claim") {
      for (const seat of [0, 1, 2, 3] as Seat[]) if (s.phase === "claim" && has(s, seat, "pass")) s = act(s, seat, "pass");
    } else if (s.phase === "draw") s = act(s, s.turn, "draw");
    else s = applyAction(s, s.turn, legalActions(s, s.turn).filter((a) => a.type === "discard").at(-1)!);
  }
  assert.ok(s.result?.type === "draw");
  assert.equal(wallLeft(s), 0);
  assert.ok(s.wall.length <= DEFAULT_RULESET.deadWall);
  valid(s);
});

test("a view holds nothing hidden", () => {
  const s = fresh(5);
  const view = playerView(s, 1);
  const json = JSON.stringify(view);
  assert.ok(!("wall" in view));
  view.players.forEach((p) => assert.ok(!("hand" in p)));
  assert.deepEqual(view.hand, s.players[1].hand);
  assert.ok(!json.includes(JSON.stringify(s.players[0].hand)));
});

test("tile text helper gives distinct tiles", () => {
  assert.equal(new Set(tiles("1111m")).size, 4);
});
