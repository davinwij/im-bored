import { create } from "zustand";
import { persist } from "zustand/middleware";
import { ARCANA_SETTINGS_KEY } from "../../lib/storageKeys";

export type Speed = "normal" | "fast" | "instant";
const SPEEDS: Speed[] = ["normal", "fast", "instant"];

interface Settings {
  soundOn: boolean;
  /** From 0 to 1. */
  volume: number;
  speed: Speed;
}

interface SettingsState extends Settings {
  toggleSound: () => void;
  setVolume: (volume: number) => void;
  setSpeed: (speed: Speed) => void;
}

const clamp = (v: number) => Math.min(1, Math.max(0, v));

export const useArcanaSettings = create<SettingsState>()(
  persist(
    (set) => ({
      soundOn: true,
      volume: 0.6,
      speed: "normal",
      toggleSound: () => set((s) => ({ soundOn: !s.soundOn })),
      setVolume: (volume) => set({ volume: clamp(volume) }),
      setSpeed: (speed) => SPEEDS.includes(speed) && set({ speed }),
    }),
    {
      name: ARCANA_SETTINGS_KEY,
      skipHydration: true,
      merge: (saved, current) => {
        const data = (saved ?? {}) as Partial<Settings>;
        return {
          ...current,
          soundOn: typeof data.soundOn === "boolean" ? data.soundOn : current.soundOn,
          volume: typeof data.volume === "number" && Number.isFinite(data.volume) ? clamp(data.volume) : current.volume,
          speed: SPEEDS.includes(data.speed as Speed) ? (data.speed as Speed) : current.speed,
        };
      },
    },
  ),
);
