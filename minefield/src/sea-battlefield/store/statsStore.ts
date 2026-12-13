import { create } from "zustand";
import { persist } from "zustand/middleware";
import { SEA_STATS_KEY } from "../../lib/storageKeys";
import { EMPTY_STATISTICS, readStatistics, withShot, withWin, type Statistics } from "../lib/statistics";
import type { Shot } from "../types/game";

interface StatsState extends Statistics {
  recordShot: (shot: Shot, firstOfMatch: boolean) => void;
  recordWin: (accuracyPercent: number, timeMs: number) => void;
}

export const useSeaStats = create<StatsState>()(
  persist(
    (set) => ({
      ...EMPTY_STATISTICS,
      recordShot: (shot, firstOfMatch) => set((s) => withShot(s, shot, firstOfMatch)),
      recordWin: (accuracyPercent, timeMs) => set((s) => withWin(s, accuracyPercent, timeMs)),
    }),
    {
      name: SEA_STATS_KEY,
      // The server has no localStorage, so the app loads saved data after mounting.
      skipHydration: true,
      merge: (saved, current) => ({ ...current, ...readStatistics(saved) }),
    },
  ),
);
