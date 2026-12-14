import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DISPATCHER_SETTINGS_KEY } from "../../lib/storageKeys";

export type ThemeSetting = "system" | "light" | "dark";
export type MotionSetting = "system" | "reduced" | "full";

export interface Settings {
  theme: ThemeSetting;
  motion: MotionSetting;
  soundOn: boolean;
  musicOn: boolean;
  /** Small text hints on the map for new players. */
  hints: boolean;
}

export const DEFAULT_SETTINGS: Settings = { theme: "system", motion: "system", soundOn: true, musicOn: false, hints: true };

interface SettingsState extends Settings {
  change: (patch: Partial<Settings>) => void;
}

const oneOf = <T>(value: unknown, options: readonly T[], fallback: T): T =>
  options.includes(value as T) ? (value as T) : fallback;
const bool = (value: unknown, fallback: boolean) => (typeof value === "boolean" ? value : fallback);

/** Ignores values that were edited by hand or are no longer valid. */
export function cleanSettings(saved: unknown, current: Settings = DEFAULT_SETTINGS): Settings {
  const d = (saved ?? {}) as Partial<Settings>;
  return {
    theme: oneOf(d.theme, ["system", "light", "dark"], current.theme),
    motion: oneOf(d.motion, ["system", "reduced", "full"], current.motion),
    soundOn: bool(d.soundOn, current.soundOn),
    musicOn: bool(d.musicOn, current.musicOn),
    hints: bool(d.hints, current.hints),
  };
}

export const useDispatcherSettings = create<SettingsState>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      change: (patch) => set((s) => cleanSettings({ ...s, ...patch }, s)),
    }),
    {
      name: DISPATCHER_SETTINGS_KEY,
      skipHydration: true,
      partialize: ({ theme, motion, soundOn, musicOn, hints }) => ({ theme, motion, soundOn, musicOn, hints }),
      merge: (saved, current) => ({ ...current, ...cleanSettings(saved, current) }),
    },
  ),
);
