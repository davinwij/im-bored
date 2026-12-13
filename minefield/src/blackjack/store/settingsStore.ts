import { create } from "zustand";
import { persist } from "zustand/middleware";
import { BJ_SETTINGS_KEY } from "../../lib/storageKeys";
import { DECK_CHOICES, DEFAULT_LIMIT, isLimitId, type LimitId } from "../lib/limits";
import { DEFAULT_BJ_THEME, isBjThemeId, type BjThemeId } from "../lib/themes";
import type { Rules } from "../types/blackjack";

interface Settings {
  theme: BjThemeId;
  soundOn: boolean;
  /** From 0 to 1. */
  volume: number;
  surrender: boolean;
  decks: number;
  limit: LimitId;
}

interface SettingsState extends Settings {
  setTheme: (theme: BjThemeId) => void;
  toggleSound: () => void;
  setVolume: (volume: number) => void;
  toggleSurrender: () => void;
  setDecks: (decks: number) => void;
  setLimit: (limit: LimitId) => void;
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const isDecks = (value: unknown): value is number => DECK_CHOICES.some((n) => n === value);

export const useBjSettings = create<SettingsState>()(
  persist(
    (set) => ({
      theme: DEFAULT_BJ_THEME,
      soundOn: true,
      volume: 0.6,
      surrender: true,
      decks: 6,
      limit: DEFAULT_LIMIT,
      setTheme: (theme) => set({ theme }),
      toggleSound: () => set((s) => ({ soundOn: !s.soundOn })),
      setVolume: (volume) => set({ volume: clamp(volume) }),
      toggleSurrender: () => set((s) => ({ surrender: !s.surrender })),
      setDecks: (decks) => isDecks(decks) && set({ decks }),
      setLimit: (limit) => set({ limit }),
    }),
    {
      name: BJ_SETTINGS_KEY,
      skipHydration: true,
      // Ignore values that were edited by hand or are no longer valid.
      merge: (saved, current) => {
        const data = (saved ?? {}) as Partial<Settings>;
        return {
          ...current,
          theme: isBjThemeId(data.theme) ? data.theme : current.theme,
          soundOn: typeof data.soundOn === "boolean" ? data.soundOn : current.soundOn,
          volume: typeof data.volume === "number" && Number.isFinite(data.volume) ? clamp(data.volume) : current.volume,
          surrender: typeof data.surrender === "boolean" ? data.surrender : current.surrender,
          decks: isDecks(data.decks) ? data.decks : current.decks,
          limit: isLimitId(data.limit) ? data.limit : current.limit,
        };
      },
    },
  ),
);

export function currentRules(): Rules {
  const { decks, surrender } = useBjSettings.getState();
  return { decks, surrender, reshuffleAt: 0.25 };
}
