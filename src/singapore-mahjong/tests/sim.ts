/** Plays whole rounds with AIs in every seat, checking the state after every action. */
import { DEFAULT_RULESET } from "../data/ruleset";
import { chooseAction, type AIConfig } from "../engine/ai/aiPlayer";
import { seededRng } from "../engine/random";
import { findProblems } from "../engine/rules/invariants";
import { actingSeats, applyAction, createRound, playerView } from "../engine/rules/rulesEngine";
import { settle } from "../engine/scoring/scoringEngine";
import type { Level, Personality, RoundState, Ruleset, Seat } from "../types/mahjong";

const STYLES: Personality[] = ["aggressor", "defender", "strategist"];

export function playRound(levels: Level[], seed: number, ruleset: Ruleset = DEFAULT_RULESET, check = true) {
  const rng = seededRng(seed ^ 0x5eed);
  let s: RoundState = createRound({ ruleset, seed, dealer: (seed % 4) as Seat, roundWind: seed % 4 });
  const configs: AIConfig[] = levels.map((level, i) => ({ level, personality: STYLES[(i + seed) % 3] }));
  let steps = 0;
  while (s.phase !== "over") {
    const seat = actingSeats(s)[0];
    if (seat === undefined) throw new Error(`seed ${seed}: stuck in ${s.phase}`);
    if (++steps > 800) throw new Error(`seed ${seed}: round never ends`);
    s = applyAction(s, seat, chooseAction(playerView(s, seat), configs[seat], rng));
    if (check) {
      const problems = findProblems(s);
      if (problems.length) throw new Error(`seed ${seed} step ${steps}: ${problems.join("; ")}`);
    }
  }
  if (s.result!.type === "win") {
    const expected = [0, 0, 0, 0];
    for (const w of s.result!.winners) {
      if (w.score.tai < ruleset.minTai || w.score.tai > ruleset.maxTai) throw new Error(`seed ${seed}: bad tai`);
      settle(w.score.tai, w.seat, w.from, ruleset).forEach((d, i) => (expected[i] += d));
    }
    if (expected.join() !== s.result!.deltas.join()) throw new Error(`seed ${seed}: scores disagree`);
  }
  return s;
}
