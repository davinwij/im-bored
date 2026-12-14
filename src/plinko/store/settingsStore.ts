import { create } from "zustand";
import { persist } from "zustand/middleware";
import { PLINKO_SETTINGS_KEY } from "../../lib/storageKeys";
import { BALLS } from "../lib/config";
import type { BallTypeId } from "../types/plinko";

interface Settings {
  soundOn: boolean;
  musicOn: boolean;
  /** From 0 to 1. */
  volume: number;
  shake: boolean;
  ball: BallTypeId;
}

interface SettingsState extends Settings {
  toggleSound: () => void;
  toggleMusic: () => void;
  setVolume: (volume: number) => void;
  toggleShake: () => void;
  setBall: (ball: BallTypeId) => void;
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));
export const isBallId = (value: unknown): value is BallTypeId => typeof value === "string" && value in BALLS;

export const usePlinkoSettings = create<SettingsState>()(
  persist(
    (set) => ({
      soundOn: true,
      musicOn: true,
      volume: 0.6,
      shake: true,
      ball: "classic",
      toggleSound: () => set((s) => ({ soundOn: !s.soundOn })),
      toggleMusic: () => set((s) => ({ musicOn: !s.musicOn })),
      setVolume: (volume) => set({ volume: clamp(volume) }),
      toggleShake: () => set((s) => ({ shake: !s.shake })),
      setBall: (ball) => isBallId(ball) && set({ ball }),
    }),
    {
      name: PLINKO_SETTINGS_KEY,
      skipHydration: true,
      // Ignore values that were edited by hand or are no longer valid.
      merge: (saved, current) => {
        const data = (saved ?? {}) as Partial<Settings>;
        return {
          ...current,
          soundOn: typeof data.soundOn === "boolean" ? data.soundOn : current.soundOn,
          musicOn: typeof data.musicOn === "boolean" ? data.musicOn : current.musicOn,
          volume: typeof data.volume === "number" && Number.isFinite(data.volume) ? clamp(data.volume) : current.volume,
          shake: typeof data.shake === "boolean" ? data.shake : current.shake,
          ball: isBallId(data.ball) ? data.ball : current.ball,
        };
      },
    },
  ),
);
