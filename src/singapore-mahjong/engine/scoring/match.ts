/** A match is one or more rounds: running scores, and who deals next. */
import type { Mode, RoundResult, Ruleset, Seat } from "../../types/mahjong";

export interface Match {
  mode: Mode;
  /** 0 means no fixed end (Practice). */
  rounds: number;
  /** Rounds finished. */
  played: number;
  scores: number[];
  dealer: Seat;
  roundWind: number;
  finished: boolean;
}

export const createMatch = (mode: Mode, tournamentRounds: number): Match => ({
  mode,
  rounds: mode === "quick" ? 1 : mode === "tournament" ? tournamentRounds : 0,
  played: 0,
  scores: [0, 0, 0, 0],
  dealer: 0,
  roundWind: 0,
  finished: false,
});

export function applyRound(match: Match, result: RoundResult, ruleset: Ruleset): Match {
  const repeats =
    result.type === "draw"
      ? ruleset.dealerRepeatsOnDraw
      : ruleset.dealerRepeatsOnWin && result.winners.some((w) => w.seat === match.dealer);
  const dealer = repeats ? match.dealer : (((match.dealer + 1) % 4) as Seat);
  // The prevailing wind moves on once the deal has been round the table.
  const roundWind = !repeats && dealer === 0 ? (match.roundWind + 1) % 4 : match.roundWind;
  const played = match.played + 1;
  return {
    ...match,
    played,
    scores: match.scores.map((s, i) => s + result.deltas[i]),
    dealer,
    roundWind,
    finished: match.rounds > 0 && played >= match.rounds,
  };
}

/** 1 for the leader; equal scores share a place. */
export const rankOfSeat = (scores: number[], seat: number) => 1 + scores.filter((s) => s > scores[seat]).length;
