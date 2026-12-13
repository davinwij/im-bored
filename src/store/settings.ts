import { create } from "zustand";
import { persist } from "zustand/middleware";
import { isDifficultyId, type DifficultyId } from "../game/difficulty";
import { SETTINGS_KEY } from "../lib/storageKeys";
import { DEFAULT_THEME, isThemeId, type ThemeId } from "../lib/themes";

interface Settings {
  theme: ThemeId;
  soundOn: boolean;
  difficulty: DifficultyId;
  /** Swaps the controls: click or tap flags, right click or long press reveals. */
  clickFlags: boolean;
}

interface SettingsState extends Settings {
  setTheme: (theme: ThemeId) => void;
  toggleSound: () => void;
  setDifficulty: (difficulty: DifficultyId) => void;
  setClickFlags: (clickFlags: boolean) => void;
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      theme: DEFAULT_THEME,
      soundOn: true,
      difficulty: "easy",
      clickFlags: false,
      setTheme: (theme) => set({ theme }),
      toggleSound: () => set((s) => ({ soundOn: !s.soundOn })),
      setDifficulty: (difficulty) => set({ difficulty }),
      setClickFlags: (clickFlags) => set({ clickFlags }),
    }),
    {
      name: SETTINGS_KEY,
      // The server has no localStorage, so the app loads saved data after mounting.
      skipHydration: true,
      // Ignore values that were edited by hand or are no longer valid.
      merge: (saved, current) => {
        const data = (saved ?? {}) as Partial<Settings>;
        return {
          ...current,
          theme: isThemeId(data.theme) ? data.theme : current.theme,
          soundOn: typeof data.soundOn === "boolean" ? data.soundOn : current.soundOn,
          clickFlags: typeof data.clickFlags === "boolean" ? data.clickFlags : current.clickFlags,
          difficulty: isDifficultyId(data.difficulty) ? data.difficulty : current.difficulty,
        };
      },
    },
  ),
);
