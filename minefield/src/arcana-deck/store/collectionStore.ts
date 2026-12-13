import { create } from "zustand";
import { persist } from "zustand/middleware";
import { ARCANA_COLLECTION_KEY } from "../../lib/storageKeys";
import type { Card } from "../types/card";
import type { ComboId, PlayResult } from "../types/scoring";
import type { Run } from "../types/run";
import { ACHIEVEMENTS } from "../data/achievements";

export interface DailyResult {
  date: string;
  /** Total points over the run. */
  score: number;
  /** Encounters reached, 1 to 12. */
  reached: number;
  won: boolean;
}

export interface Meta {
  totalRuns: number;
  victories: number;
  /** Best single hand. */
  bestHand: { total: number; combo: ComboId } | null;
  bestRunScore: number;
  /** Furthest encounter reached, counted from 1. */
  highestEncounter: number;
  combosPlayed: number;
  combos: Partial<Record<ComboId, number>>;
  cardUse: Record<string, number>;
  coinsCollected: number;
  achievements: string[];
  daily: Record<string, DailyResult>;
  /** Run ids already counted, so a run is never counted twice. */
  recorded: string[];
  tutorialSeen: boolean;
}

const EMPTY: Meta = {
  totalRuns: 0,
  victories: 0,
  bestHand: null,
  bestRunScore: 0,
  highestEncounter: 0,
  combosPlayed: 0,
  combos: {},
  cardUse: {},
  coinsCollected: 0,
  achievements: [],
  daily: {},
  recorded: [],
  tutorialSeen: false,
};

interface CollectionState extends Meta {
  /** Counts one played hand. */
  recordPlay: (result: PlayResult, cards: Card[]) => void;
  /** Counts a finished or abandoned run once. */
  recordRunEnd: (run: Run) => void;
  /** Checks achievements against the run. Returns the names of new ones. */
  checkAchievements: (run: Run) => string[];
  seeTutorial: () => void;
  reset: () => void;
}

/** Relic and Arcana ids unlocked by achievements. */
export function unlockedContent(achievements: readonly string[]) {
  const relics: string[] = [];
  const arcana: string[] = [];
  for (const a of ACHIEVEMENTS) {
    if (!achievements.includes(a.id)) continue;
    if (a.unlocks?.relic) relics.push(a.unlocks.relic);
    if (a.unlocks?.arcana) arcana.push(a.unlocks.arcana);
  }
  return { relics, arcana };
}

export const endlessUnlocked = (meta: Pick<Meta, "achievements">) => meta.achievements.includes("victory");

export const useCollection = create<CollectionState>()(
  persist(
    (set, get) => ({
      ...EMPTY,
      recordPlay: (result, cards) =>
        set((s) => {
          const cardUse = { ...s.cardUse };
          for (const c of cards) cardUse[`${c.rank}-${c.suit}`] = (cardUse[`${c.rank}-${c.suit}`] ?? 0) + 1;
          return {
            combosPlayed: s.combosPlayed + 1,
            combos: { ...s.combos, [result.combo]: (s.combos[result.combo] ?? 0) + 1 },
            cardUse,
            bestHand: !s.bestHand || result.total > s.bestHand.total ? { total: result.total, combo: result.combo } : s.bestHand,
          };
        }),
      recordRunEnd: (run) => {
        const s = get();
        if (s.recorded.includes(run.id)) return;
        const won = run.phase === "victory";
        const reached = run.encounterIndex + 1;
        const daily = { ...s.daily };
        if (run.daily && !daily[run.daily.date]) {
          daily[run.daily.date] = { date: run.daily.date, score: run.stats.totalScore, reached, won };
        }
        set({
          totalRuns: s.totalRuns + 1,
          victories: s.victories + (won ? 1 : 0),
          bestRunScore: Math.max(s.bestRunScore, run.stats.totalScore),
          highestEncounter: Math.max(s.highestEncounter, reached),
          coinsCollected: s.coinsCollected + run.stats.coinsEarned,
          daily,
          recorded: [...s.recorded.slice(-50), run.id],
        });
      },
      checkAchievements: (run) => {
        const s = get();
        const victories = s.victories + (run.phase === "victory" && !s.recorded.includes(run.id) ? 1 : 0);
        const fresh = ACHIEVEMENTS.filter((a) => !s.achievements.includes(a.id) && a.test({ run, victories }));
        if (fresh.length) set({ achievements: [...s.achievements, ...fresh.map((a) => a.id)] });
        // The furthest encounter counts as soon as it is reached.
        if (run.encounterIndex + 1 > s.highestEncounter) set({ highestEncounter: run.encounterIndex + 1 });
        return fresh.map((a) => a.name);
      },
      seeTutorial: () => set({ tutorialSeen: true }),
      reset: () => set({ ...EMPTY, tutorialSeen: true }),
    }),
    {
      name: ARCANA_COLLECTION_KEY,
      skipHydration: true,
      merge: (saved, current) => {
        const data = (saved ?? {}) as Partial<Meta>;
        const num = (v: unknown, d: number) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : d);
        const obj = <T>(v: unknown, d: T): T => (v && typeof v === "object" && !Array.isArray(v) ? (v as T) : d);
        const list = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
        return {
          ...current,
          totalRuns: num(data.totalRuns, 0),
          victories: num(data.victories, 0),
          bestHand: data.bestHand && typeof data.bestHand.total === "number" ? data.bestHand : null,
          bestRunScore: num(data.bestRunScore, 0),
          highestEncounter: num(data.highestEncounter, 0),
          combosPlayed: num(data.combosPlayed, 0),
          combos: obj(data.combos, {}),
          cardUse: obj(data.cardUse, {}),
          coinsCollected: num(data.coinsCollected, 0),
          achievements: list(data.achievements),
          daily: obj(data.daily, {}),
          recorded: list(data.recorded),
          tutorialSeen: data.tutorialSeen === true,
        };
      },
    },
  ),
);
