import type { Shot } from "../types/game";

export interface Statistics {
  /** Matches in which at least one shot was fired. */
  played: number;
  won: number;
  shots: number;
  hits: number;
  shipsDestroyed: number;
  /** Best of the won matches, as a percentage. */
  bestAccuracy: number | null;
  fastestWinMs: number | null;
}

export const EMPTY_STATISTICS: Statistics = {
  played: 0,
  won: 0,
  shots: 0,
  hits: 0,
  shipsDestroyed: 0,
  bestAccuracy: null,
  fastestWinMs: null,
};

export function withShot(stats: Statistics, shot: Shot, firstOfMatch: boolean): Statistics {
  return {
    ...stats,
    played: stats.played + (firstOfMatch ? 1 : 0),
    shots: stats.shots + 1,
    hits: stats.hits + (shot.result === "miss" ? 0 : 1),
    shipsDestroyed: stats.shipsDestroyed + (shot.sunk ? 1 : 0),
  };
}

export function withWin(stats: Statistics, accuracyPercent: number, timeMs: number): Statistics {
  return {
    ...stats,
    won: stats.won + 1,
    bestAccuracy: Math.max(stats.bestAccuracy ?? 0, accuracyPercent),
    fastestWinMs: Math.min(stats.fastestWinMs ?? Infinity, timeMs),
  };
}

/** Keeps only sensible values from storage, which anyone can edit. */
export function readStatistics(saved: unknown): Statistics {
  const data = (saved ?? {}) as Record<string, unknown>;
  const result = { ...EMPTY_STATISTICS };
  for (const key of Object.keys(result) as (keyof Statistics)[]) {
    const value = data[key];
    if (typeof value === "number" && Number.isFinite(value) && value >= 0) result[key] = value;
  }
  return result;
}
