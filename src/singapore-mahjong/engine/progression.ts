/** Statistics and which AI levels are open. Practice games are never recorded. */
import type { Level, Mode } from "../types/mahjong";

export interface Stats {
  /** Finished matches: a Quick Match round or a whole tournament. */
  matches: number;
  wins: number;
  losses: number;
  draws: number;
  totalTai: number;
  highestTai: number;
  streak: number;
  bestStreak: number;
  playedByLevel: Record<Level, number>;
  winsByLevel: Record<Level, number>;
  tournaments: number;
  tournamentWins: number;
  recentTournaments: { level: Level; rank: number; score: number }[];
}

export type Outcome = "win" | "loss" | "draw";

const perLevel = (): Record<Level, number> => ({ 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 });

export const emptyStats = (): Stats => ({
  matches: 0,
  wins: 0,
  losses: 0,
  draws: 0,
  totalTai: 0,
  highestTai: 0,
  streak: 0,
  bestStreak: 0,
  playedByLevel: perLevel(),
  winsByLevel: perLevel(),
  tournaments: 0,
  tournamentWins: 0,
  recentTournaments: [],
});

export function recordMatch(stats: Stats, level: Level, mode: Mode, outcome: Outcome, rank: number, score: number): Stats {
  if (mode === "practice") return stats;
  const streak = outcome === "win" ? stats.streak + 1 : 0;
  const next: Stats = {
    ...stats,
    matches: stats.matches + 1,
    wins: stats.wins + (outcome === "win" ? 1 : 0),
    losses: stats.losses + (outcome === "loss" ? 1 : 0),
    draws: stats.draws + (outcome === "draw" ? 1 : 0),
    streak,
    bestStreak: Math.max(stats.bestStreak, streak),
    playedByLevel: { ...stats.playedByLevel, [level]: stats.playedByLevel[level] + 1 },
    winsByLevel: { ...stats.winsByLevel, [level]: stats.winsByLevel[level] + (outcome === "win" ? 1 : 0) },
  };
  if (mode === "tournament") {
    next.tournaments++;
    if (outcome === "win") next.tournamentWins++;
    next.recentTournaments = [{ level, rank, score }, ...stats.recentTournaments].slice(0, 10);
  }
  return next;
}

/** The player's own winning hand, counted as soon as the round ends. */
export function recordHand(stats: Stats, mode: Mode, tai: number): Stats {
  if (mode === "practice") return stats;
  return { ...stats, totalTai: stats.totalTai + tai, highestTai: Math.max(stats.highestTai, tai) };
}

export const UNLOCKS: { level: Level; need: number; text: string; have: (s: Stats) => number }[] = [
  { level: 1, need: 0, text: "Open from the start", have: () => 0 },
  { level: 2, need: 3, text: "Complete 3 matches", have: (s) => s.matches },
  { level: 3, need: 3, text: "Win 3 matches", have: (s) => s.wins },
  { level: 4, need: 5, text: "Win 5 matches against Intermediate", have: (s) => s.winsByLevel[3] },
  { level: 5, need: 5, text: "Win 5 matches against Advanced", have: (s) => s.winsByLevel[4] },
  { level: 6, need: 5, text: "Win 5 matches against Expert", have: (s) => s.winsByLevel[5] },
];

export const isUnlocked = (level: Level, stats: Stats) => {
  const rule = UNLOCKS[level - 1];
  return rule.have(stats) >= rule.need;
};

export const highestDefeated = (stats: Stats): Level | 0 =>
  ([6, 5, 4, 3, 2, 1] as Level[]).find((l) => stats.winsByLevel[l] > 0) ?? 0;

export const winRate = (stats: Stats) => (stats.matches ? stats.wins / stats.matches : 0);
