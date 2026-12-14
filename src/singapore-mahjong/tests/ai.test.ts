import assert from "node:assert/strict";
import { test } from "node:test";
import { kindOf } from "../data/tiles";
import { chooseAction, hint, rankDiscards } from "../engine/ai/aiPlayer";
import { seededRng, shuffle } from "../engine/random";
import { applyAction, legalActions, playerView, sameAction } from "../engine/rules/rulesEngine";
import { ALL_LEVELS } from "../data/levels";
import type { Level, RoundState } from "../types/mahjong";
import { kinds, stacked } from "./helpers";
import { playRound } from "./sim";

const config = (level: Level) => ({ level, personality: "strategist" as const });

test("every level only ever picks legal actions", () => {
  for (const level of ALL_LEVELS) {
    const s = stacked({ hands: { 0: "123m 456m 78p 2s 5s ESRR" } });
    const view = playerView(s, 0);
    const action = chooseAction(view, config(level), seededRng(level));
    assert.ok(legalActions(s, 0).some((a) => sameAction(a, action)));
  }
});

test("efficient levels throw the loose tile and keep their sets", () => {
  const s = stacked({ hands: { 0: "123m 456m 789p 34s 55s N" } });
  for (const level of [3, 4, 5, 6] as Level[]) {
    const action = chooseAction(playerView(s, 0), config(level), () => 0.99);
    assert.ok(action.type === "discard" && kindOf(action.tile) === kinds("N")[0], `level ${level}`);
  }
});

test("discard ratings count the unseen useful tiles", () => {
  const s = stacked({ hands: { 0: "123m 456m 789p 34s 55s N" } });
  const best = rankDiscards(playerView(s, 0), config(5))[0];
  assert.equal(best.shanten, 0);
  assert.ok(best.useful > 0 && best.useful <= 8);
});

test("every level takes a win", () => {
  const s = stacked({ hands: { 0: "123m 456m 789m 123p 55s" } });
  for (const level of ALL_LEVELS) assert.equal(chooseAction(playerView(s, 0), config(level), () => 0.1).type, "win");
});

/** A round where seat 0 has shown three dot sets and seat 1 has a hopeless hand. */
function threatened(): RoundState {
  const s = stacked({ hands: { 1: "147m 258s 19m ESWN 5p" }, dealer: 1 });
  const flush = [[9, 10, 11], [12, 13, 14], [15, 15, 15]];
  s.players[0].melds = flush.map((set, i) => ({
    type: i === 2 ? "pong" : "chow",
    tiles: set.map((k, n) => k * 4 + n),
    concealed: false,
    from: 3,
  }));
  s.players[0].river = [...Array(12).keys()].map((i) => (i % 2 ? 1 : 20));
  return s;
}

test("strong levels defend against a dangerous opponent", () => {
  const view = playerView(threatened(), 1);
  const dots = kinds("5p")[0];
  for (const level of [5, 6] as Level[]) {
    const options = rankDiscards(view, config(level));
    const danger = options.find((o) => kindOf(o.tile) === dots)!;
    assert.ok(danger.risk > 0);
    assert.notEqual(kindOf(options[0].tile), dots, `level ${level}`);
    assert.ok(options[0].risk < danger.risk);
  }
  assert.equal(rankDiscards(view, config(3)).find((o) => kindOf(o.tile) === dots)!.risk < 1, true);
});

test("decisions do not change when the hidden tiles change", () => {
  let checked = 0;
  for (let seed = 1; seed <= 12; seed++) {
    let s = stacked({ dealer: 0 });
    s = applyAction(s, 0, legalActions(s, 0).find((a) => a.type === "discard")!);
    if (s.phase !== "draw") continue;
    s = applyAction(s, s.turn, { type: "draw" });
    const seat = s.turn;
    // Shuffle everything this seat cannot see: other hands and the wall.
    const other = structuredClone(s);
    const others = [0, 1, 2, 3].filter((i) => i !== seat);
    const pool = shuffle([...other.wall.filter((t) => t < 136), ...others.flatMap((i) => other.players[i].hand)], seededRng(seed));
    for (const i of others) other.players[i].hand = pool.splice(0, other.players[i].hand.length);
    other.wall = [...pool, ...other.wall.filter((t) => t >= 136)];
    assert.deepEqual(playerView(other, seat).hand, playerView(s, seat).hand);
    for (const level of ALL_LEVELS) {
      assert.deepEqual(
        chooseAction(playerView(other, seat), config(level), seededRng(seed)),
        chooseAction(playerView(s, seat), config(level), seededRng(seed)),
      );
    }
    checked++;
  }
  assert.ok(checked > 0);
});

test("a hint names a legal action", () => {
  const s = stacked({ hands: { 0: "123m 456m 789p 34s 55s N" } });
  const view = playerView(s, 0);
  const h = hint(view)!;
  assert.ok(view.legal.some((a) => sameAction(a, h.action)));
  assert.match(h.text, /North Wind/);
});

test("higher levels beat lower ones over many rounds", () => {
  const wins = { low: 0, high: 0 };
  for (let seed = 0; seed < 240; seed++) {
    // Swap which seats are strong every other round.
    const high = seed % 2 === 0 ? [0, 2] : [1, 3];
    const levels = [0, 1, 2, 3].map((i) => (high.includes(i) ? 5 : 1)) as Level[];
    const result = playRound(levels, seed, undefined, false).result!;
    if (result.type === "win") wins[high.includes(result.winners[0].seat) ? "high" : "low"]++;
  }
  assert.ok(wins.high > wins.low * 2, JSON.stringify(wins));
});
