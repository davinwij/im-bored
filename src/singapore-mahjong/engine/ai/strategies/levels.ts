/** What each difficulty can do. Higher levels see more in the same public information. */
import type { Level } from "../../../types/mahjong";

export interface LevelProfile {
  level: Level;
  /** "random": mostly luck. "shape": pairs and sequences. "efficiency": shanten and useful draws. */
  method: "random" | "shape" | "efficiency";
  /** Chance of simply playing a worse tile. */
  blunder: number;
  /** Counts exposed melds when judging which tiles are left. */
  seesMelds: boolean;
  /** Weight of the value of the hand against its speed. */
  value: number;
  /** Weight of the risk of a discard. */
  defense: number;
  /** Gives up and discards safely when far behind a dangerous opponent. */
  folds: boolean;
  /** Also looks at the draw after the next one. */
  lookahead: boolean;
}

export const LEVEL_PROFILES: Record<Level, LevelProfile> = {
  1: { level: 1, method: "random", blunder: 0.45, seesMelds: false, value: 0, defense: 0, folds: false, lookahead: false },
  2: { level: 2, method: "shape", blunder: 0.15, seesMelds: false, value: 0, defense: 0, folds: false, lookahead: false },
  3: { level: 3, method: "efficiency", blunder: 0.06, seesMelds: false, value: 0.5, defense: 0.15, folds: false, lookahead: false },
  4: { level: 4, method: "efficiency", blunder: 0, seesMelds: true, value: 1, defense: 0.6, folds: false, lookahead: false },
  5: { level: 5, method: "efficiency", blunder: 0, seesMelds: true, value: 0.5, defense: 1, folds: true, lookahead: false },
  6: { level: 6, method: "efficiency", blunder: 0, seesMelds: true, value: 0.6, defense: 0.6, folds: true, lookahead: true },
};
