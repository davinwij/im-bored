import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { DifficultyId } from "../game/difficulty";
import type { Stars } from "../game/rating";
import { STATS_KEY } from "../lib/storageKeys";

export interface Stats {
  played: number;
  won: number;
  lost: number;
  /** Wins in a row up to now. A loss resets it. */
  streak: number;
  playTimeMs: number;
  bestTimes: Partial<Record<DifficultyId, number>>;
  bestStars: Partial<Record<DifficultyId, Stars>>;
}

interface StatsState extends Stats {
  /** Records a win and reports whether it set a new best time. */
  recordWin: (difficulty: DifficultyId, timeMs: number, stars: Stars) => boolean;
  recordLoss: (timeMs: number) => void;
  /** Time spent on games that don't count as a win or a loss. */
  addPlayTime: (ms: number) => void;
}

export const EMPTY_STATS: Stats = {
  played: 0,
  won: 0,
  lost: 0,
  streak: 0,
  playTimeMs: 0,
  bestTimes: {},
  bestStars: {},
};

export function winRate({ won, played }: Pick<Stats, "won" | "played">): number {
  return played === 0 ? 0 : Math.round((won / played) * 100);
}

export const useStats = create<StatsState>()(
  persist(
    (set, get) => ({
      ...EMPTY_STATS,

      recordWin: (difficulty, timeMs, stars) => {
        const s = get();
        const previous = s.bestTimes[difficulty];
        const isNewBest = previous === undefined || timeMs < previous;
        set({
          played: s.played + 1,
          won: s.won + 1,
          streak: s.streak + 1,
          playTimeMs: s.playTimeMs + timeMs,
          bestTimes: isNewBest ? { ...s.bestTimes, [difficulty]: timeMs } : s.bestTimes,
          bestStars: {
            ...s.bestStars,
            [difficulty]: Math.max(stars, s.bestStars[difficulty] ?? 0) as Stars,
          },
        });
        return isNewBest;
      },

      recordLoss: (timeMs) =>
        set((s) => ({
          played: s.played + 1,
          lost: s.lost + 1,
          streak: 0,
          playTimeMs: s.playTimeMs + timeMs,
        })),

      addPlayTime: (ms) => set((s) => ({ playTimeMs: s.playTimeMs + ms })),
    }),
    { name: STATS_KEY, skipHydration: true },
  ),
);
