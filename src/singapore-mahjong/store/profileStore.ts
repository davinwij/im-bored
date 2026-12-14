import { create } from "zustand";
import { persist } from "zustand/middleware";
import { MAHJONG_PROFILE_KEY } from "../../lib/storageKeys";
import { ALL_LEVELS, isLevel } from "../data/levels";
import { emptyStats, recordHand, recordMatch, type Outcome, type Stats } from "../engine/progression";
import type { Level, Mode } from "../types/mahjong";

interface ProfileState {
  stats: Stats;
  finishMatch: (level: Level, mode: Mode, outcome: Outcome, rank: number, score: number) => void;
  winHand: (mode: Mode, tai: number) => void;
  reset: () => void;
}

const num = (value: unknown, min = 0) =>
  typeof value === "number" && Number.isFinite(value) && value >= min ? value : 0;

function byLevel(value: unknown) {
  const data = (value ?? {}) as Record<number, unknown>;
  return Object.fromEntries(ALL_LEVELS.map((l) => [l, num(data[l])])) as Record<Level, number>;
}

function cleanStats(value: unknown): Stats {
  const d = (value ?? {}) as Partial<Stats>;
  const out = emptyStats();
  for (const key of ["matches", "wins", "losses", "draws", "totalTai", "highestTai", "streak", "bestStreak", "tournaments", "tournamentWins"] as const)
    out[key] = num(d[key]);
  out.playedByLevel = byLevel(d.playedByLevel);
  out.winsByLevel = byLevel(d.winsByLevel);
  if (Array.isArray(d.recentTournaments))
    out.recentTournaments = d.recentTournaments
      .filter((t) => t && isLevel(t.level) && Number.isFinite(t.rank) && Number.isFinite(t.score))
      .slice(0, 10);
  return out;
}

export const useMahjongProfile = create<ProfileState>()(
  persist(
    (set) => ({
      stats: emptyStats(),
      finishMatch: (level, mode, outcome, rank, score) =>
        set((s) => ({ stats: recordMatch(s.stats, level, mode, outcome, rank, score) })),
      winHand: (mode, tai) => set((s) => ({ stats: recordHand(s.stats, mode, tai) })),
      reset: () => set({ stats: emptyStats() }),
    }),
    {
      name: MAHJONG_PROFILE_KEY,
      skipHydration: true,
      merge: (saved, current) => ({ ...current, stats: cleanStats((saved as Partial<ProfileState> | undefined)?.stats) }),
    },
  ),
);
