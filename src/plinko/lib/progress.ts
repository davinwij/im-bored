import { ACHIEVEMENTS, BALL_LIST } from "./config";
import type { AchievementId, BallTypeId, GameRecord, ModeId } from "../types/plinko";

export interface Stats {
  games: number;
  ballsDropped: number;
  totalPoints: number;
  highestScore: number;
  highestMultiplier: number;
  bestBallScore: number;
  tenXLandings: number;
  modePlays: Record<ModeId, number>;
  bestByMode: Record<ModeId, number>;
}

export const EMPTY_STATS: Stats = {
  games: 0,
  ballsDropped: 0,
  totalPoints: 0,
  highestScore: 0,
  highestMultiplier: 0,
  bestBallScore: 0,
  tenXLandings: 0,
  modePlays: { classic: 0, chaos: 0, timeattack: 0 },
  bestByMode: { classic: 0, chaos: 0, timeattack: 0 },
};

export const MAX_HISTORY = 12;

/** Balls open up as the player plays. Classic is always there. */
export function isBallUnlocked(ball: BallTypeId, stats: Stats): boolean {
  switch (ball) {
    case "classic":
      return true;
    case "neon":
      return stats.games >= 3;
    case "bouncy":
      return stats.ballsDropped >= 50;
    case "heavy":
      return stats.highestScore >= 2000;
    case "golden":
      return stats.tenXLandings >= 1;
    case "lucky":
      return stats.tenXLandings >= 3;
  }
}

export const unlockedBalls = (stats: Stats) => BALL_LIST.filter((b) => isBallUnlocked(b.id, stats)).map((b) => b.id);

export function favoriteMode(stats: Stats): ModeId | null {
  const [mode, plays] = (Object.entries(stats.modePlays) as [ModeId, number][]).sort((a, b) => b[1] - a[1])[0];
  return plays > 0 ? mode : null;
}

export const isAchievementId = (value: unknown): value is AchievementId =>
  ACHIEVEMENTS.some((a) => a.id === value);

export function isGameRecord(value: unknown): value is GameRecord {
  const r = value as GameRecord;
  return (
    !!r &&
    (r.mode === "classic" || r.mode === "chaos" || r.mode === "timeattack") &&
    Number.isFinite(r.score) &&
    Number.isFinite(r.at)
  );
}
