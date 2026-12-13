import { create } from "zustand";
import { persist } from "zustand/middleware";
import { SEA_SETTINGS_KEY } from "../../lib/storageKeys";
import { DEFAULT_SEA_THEME, isSeaThemeId, type SeaThemeId } from "../lib/themes";

interface Settings {
  theme: SeaThemeId;
  soundOn: boolean;
  /** From 0 to 1. */
  volume: number;
}

interface SettingsState extends Settings {
  setTheme: (theme: SeaThemeId) => void;
  toggleSound: () => void;
  setVolume: (volume: number) => void;
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));

export const useSeaSettings = create<SettingsState>()(
  persist(
    (set) => ({
      theme: DEFAULT_SEA_THEME,
      soundOn: true,
      volume: 0.7,
      setTheme: (theme) => set({ theme }),
      toggleSound: () => set((s) => ({ soundOn: !s.soundOn })),
      setVolume: (volume) => set({ volume: clamp(volume) }),
    }),
    {
      name: SEA_SETTINGS_KEY,
      skipHydration: true,
      // Ignore values that were edited by hand or are no longer valid.
      merge: (saved, current) => {
        const data = (saved ?? {}) as Partial<Settings>;
        return {
          ...current,
          theme: isSeaThemeId(data.theme) ? data.theme : current.theme,
          soundOn: typeof data.soundOn === "boolean" ? data.soundOn : current.soundOn,
          volume: typeof data.volume === "number" && Number.isFinite(data.volume) ? clamp(data.volume) : current.volume,
        };
      },
    },
  ),
);
