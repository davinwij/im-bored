import { create } from "zustand";
import { persist } from "zustand/middleware";
import { PLINKO_PROFILE_KEY } from "../../lib/storageKeys";
import { ACHIEVEMENTS, BALLS, BALL_LIST } from "../lib/config";
import {
  EMPTY_STATS,
  MAX_HISTORY,
  isAchievementId,
  isBallUnlocked,
  isGameRecord,
  type Stats,
} from "../lib/progress";
import type { AchievementId, BallTypeId, GameRecord, ModeId } from "../types/plinko";

export interface Notice {
  key: string;
  kind: "achievement" | "ball";
  title: string;
  text: string;
}

interface ProfileData extends Stats {
  achievements: AchievementId[];
  history: GameRecord[];
}

interface ProfileState extends ProfileData {
  /** New unlocks waiting to be shown. Not saved. */
  notices: Notice[];
  recordDrop: () => void;
  recordLanding: (points: number, multiplier: number) => void;
  /** A bonus peg paid out. */
  recordPoints: (points: number) => void;
  recordGame: (mode: ModeId, score: number) => void;
  unlock: (id: AchievementId) => boolean;
  dismissNotice: (key: string) => void;
  reset: () => void;
}

const num = (value: unknown, fallback: number) =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : fallback;

function modeNumbers(value: unknown, fallback: Record<ModeId, number>): Record<ModeId, number> {
  const data = (value ?? {}) as Partial<Record<ModeId, unknown>>;
  return {
    classic: num(data.classic, fallback.classic),
    chaos: num(data.chaos, fallback.chaos),
    timeattack: num(data.timeattack, fallback.timeattack),
  };
}

/** Notices for any ball that `after` opens and `before` didn't. */
function newBalls(before: Stats, after: Stats): Notice[] {
  return BALL_LIST.filter((b) => !isBallUnlocked(b.id, before) && isBallUnlocked(b.id, after)).map((b) => ({
    key: `ball-${b.id}`,
    kind: "ball" as const,
    title: `${BALLS[b.id as BallTypeId].name} ball unlocked`,
    text: BALLS[b.id as BallTypeId].effect,
  }));
}

const initial: ProfileData = { ...EMPTY_STATS, achievements: [], history: [] };

const statsOf = (s: ProfileData): Stats => ({
  games: s.games,
  ballsDropped: s.ballsDropped,
  totalPoints: s.totalPoints,
  highestScore: s.highestScore,
  highestMultiplier: s.highestMultiplier,
  bestBallScore: s.bestBallScore,
  tenXLandings: s.tenXLandings,
  modePlays: s.modePlays,
  bestByMode: s.bestByMode,
});

export const usePlinkoProfile = create<ProfileState>()(
  persist(
    (set, get) => {
      /** Applies a change to the stats and queues notices for any ball it unlocks. */
      const update = (change: (s: ProfileData) => Partial<ProfileData>) =>
        set((s) => {
          const changed = change(s);
          return { ...changed, notices: [...s.notices, ...newBalls(statsOf(s), statsOf({ ...s, ...changed }))] };
        });

      return {
        ...initial,
        notices: [],
        recordDrop: () => update((s) => ({ ballsDropped: s.ballsDropped + 1 })),
        recordLanding: (points, multiplier) =>
          update((s) => ({
            totalPoints: s.totalPoints + points,
            highestMultiplier: Math.max(s.highestMultiplier, multiplier),
            bestBallScore: Math.max(s.bestBallScore, points),
            tenXLandings: s.tenXLandings + (multiplier >= 10 ? 1 : 0),
          })),
        recordPoints: (points) => update((s) => ({ totalPoints: s.totalPoints + points })),
        recordGame: (mode, score) =>
          update((s) => ({
            games: s.games + 1,
            highestScore: Math.max(s.highestScore, score),
            modePlays: { ...s.modePlays, [mode]: s.modePlays[mode] + 1 },
            bestByMode: { ...s.bestByMode, [mode]: Math.max(s.bestByMode[mode], score) },
            history: [{ mode, score, at: Date.now() }, ...s.history].slice(0, MAX_HISTORY),
          })),
        unlock: (id) => {
          if (get().achievements.includes(id)) return false;
          const info = ACHIEVEMENTS.find((a) => a.id === id);
          if (!info) return false;
          set((s) => ({
            achievements: [...s.achievements, id],
            notices: [...s.notices, { key: `ach-${id}`, kind: "achievement", title: info.name, text: info.text }],
          }));
          return true;
        },
        dismissNotice: (key) => set((s) => ({ notices: s.notices.filter((n) => n.key !== key) })),
        reset: () => set({ ...initial, notices: [] }),
      };
    },
    {
      name: PLINKO_PROFILE_KEY,
      skipHydration: true,
      partialize: (s): ProfileData => ({ ...statsOf(s), achievements: s.achievements, history: s.history }),
      // Ignore values that were edited by hand or are no longer valid.
      merge: (saved, current) => {
        const d = (saved ?? {}) as Partial<ProfileData>;
        return {
          ...current,
          games: num(d.games, 0),
          ballsDropped: num(d.ballsDropped, 0),
          totalPoints: num(d.totalPoints, 0),
          highestScore: num(d.highestScore, 0),
          highestMultiplier: num(d.highestMultiplier, 0),
          bestBallScore: num(d.bestBallScore, 0),
          tenXLandings: num(d.tenXLandings, 0),
          modePlays: modeNumbers(d.modePlays, EMPTY_STATS.modePlays),
          bestByMode: modeNumbers(d.bestByMode, EMPTY_STATS.bestByMode),
          achievements: Array.isArray(d.achievements) ? [...new Set(d.achievements.filter(isAchievementId))] : [],
          history: Array.isArray(d.history) ? d.history.filter(isGameRecord).slice(0, MAX_HISTORY) : [],
        };
      },
    },
  ),
);
