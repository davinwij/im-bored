import { create } from "zustand";
import { persist } from "zustand/middleware";
import { BJ_PROFILE_KEY } from "../../lib/storageKeys";
import {
  DAILY_BONUS,
  EMPTY_STATISTICS,
  labelRound,
  readStatistics,
  STARTING_BALANCE,
  today,
  withRound,
  type HistoryEntry,
  type Statistics,
} from "../lib/statistics";
import type { HandResult } from "../types/blackjack";

const HISTORY_LENGTH = 12;
const LABELS = new Set(["blackjack", "win", "push", "lose", "bust"]);

interface Profile extends Statistics {
  /** Virtual credits. Bets on the table are only taken off when a round is settled. */
  balance: number;
  /** Newest last. */
  history: HistoryEntry[];
  lastBonusDay: string | null;
}

interface ProfileState extends Profile {
  recordRound: (results: readonly HandResult[]) => void;
  /** Adds the daily bonus. Returns false if it was already claimed today. */
  claimBonus: () => boolean;
  /** Back to the starting balance. Statistics stay. */
  restart: () => void;
}

export const bonusAvailable = (lastBonusDay: string | null) => lastBonusDay !== today();

export const useBjProfile = create<ProfileState>()(
  persist(
    (set, get) => ({
      ...EMPTY_STATISTICS,
      balance: STARTING_BALANCE,
      history: [],
      lastBonusDay: null,
      recordRound: (results) =>
        set((s) => {
          const net = results.reduce((sum, r) => sum + r.net, 0);
          const balance = Math.max(0, s.balance + net);
          return {
            ...withRound(s, results, balance),
            balance,
            history: [...s.history, { label: labelRound(results), net }].slice(-HISTORY_LENGTH),
          };
        }),
      claimBonus: () => {
        if (!bonusAvailable(get().lastBonusDay)) return false;
        set((s) => {
          const balance = s.balance + DAILY_BONUS;
          return { balance, lastBonusDay: today(), highestBalance: Math.max(s.highestBalance, balance) };
        });
        return true;
      },
      restart: () => set({ balance: STARTING_BALANCE, currentStreak: 0 }),
    }),
    {
      name: BJ_PROFILE_KEY,
      // The server has no localStorage, so the app loads saved data after mounting.
      skipHydration: true,
      merge: (saved, current) => {
        const data = (saved ?? {}) as Partial<Profile>;
        const history = Array.isArray(data.history)
          ? data.history
              .filter((e): e is HistoryEntry => !!e && LABELS.has(e.label) && Number.isFinite(e.net))
              .slice(-HISTORY_LENGTH)
          : [];
        return {
          ...current,
          ...readStatistics(saved),
          balance:
            typeof data.balance === "number" && Number.isFinite(data.balance) && data.balance >= 0
              ? Math.floor(data.balance)
              : current.balance,
          history,
          lastBonusDay: typeof data.lastBonusDay === "string" ? data.lastBonusDay : null,
        };
      },
    },
  ),
);
