import { create } from "zustand";
import { persist } from "zustand/middleware";
import { MAHJONG_SETTINGS_KEY } from "../../lib/storageKeys";
import { isLevel, isPersonality } from "../data/levels";
import { DEFAULT_RULESET, validRuleset } from "../data/ruleset";
import type { Level, Personality, Ruleset } from "../types/mahjong";

export type AiSpeed = "slow" | "normal" | "fast";
export type AnimationLevel = "full" | "reduced" | "off";
export type SortMode = "suit" | "rank";

export interface Settings {
  level: Level;
  /** "mixed" gives each AI its own personality. */
  personality: Personality | "mixed";
  aiSpeed: AiSpeed;
  animations: AnimationLevel;
  soundOn: boolean;
  musicOn: boolean;
  autoSort: boolean;
  sortMode: SortMode;
  hints: boolean;
  tournamentRounds: number;
  ruleset: Ruleset;
}

export const DEFAULT_SETTINGS: Settings = {
  level: 1,
  personality: "mixed",
  aiSpeed: "normal",
  animations: "full",
  soundOn: true,
  musicOn: false,
  autoSort: true,
  sortMode: "suit",
  hints: true,
  tournamentRounds: 4,
  ruleset: DEFAULT_RULESET,
};

export const TOURNAMENT_LENGTHS = [4, 8, 16];

interface SettingsState extends Settings {
  change: (patch: Partial<Settings>) => void;
  resetRules: () => void;
}

const oneOf = <T>(value: unknown, options: readonly T[], fallback: T): T =>
  options.includes(value as T) ? (value as T) : fallback;
const bool = (value: unknown, fallback: boolean) => (typeof value === "boolean" ? value : fallback);

/** Ignores values that were edited by hand or are no longer valid. */
function clean(saved: unknown, current: Settings): Settings {
  const d = (saved ?? {}) as Partial<Settings>;
  return {
    level: isLevel(d.level) ? d.level : current.level,
    personality: d.personality === "mixed" || isPersonality(d.personality) ? d.personality : current.personality,
    aiSpeed: oneOf(d.aiSpeed, ["slow", "normal", "fast"], current.aiSpeed),
    animations: oneOf(d.animations, ["full", "reduced", "off"], current.animations),
    soundOn: bool(d.soundOn, current.soundOn),
    musicOn: bool(d.musicOn, current.musicOn),
    autoSort: bool(d.autoSort, current.autoSort),
    sortMode: oneOf(d.sortMode, ["suit", "rank"], current.sortMode),
    hints: bool(d.hints, current.hints),
    tournamentRounds: oneOf(d.tournamentRounds, TOURNAMENT_LENGTHS, current.tournamentRounds),
    ruleset: validRuleset(d.ruleset),
  };
}

export const useMahjongSettings = create<SettingsState>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      change: (patch) => set((s) => clean({ ...s, ...patch }, s)),
      resetRules: () => set({ ruleset: DEFAULT_RULESET }),
    }),
    {
      name: MAHJONG_SETTINGS_KEY,
      skipHydration: true,
      merge: (saved, current) => ({ ...current, ...clean(saved, current) }),
    },
  ),
);
