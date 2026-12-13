/** Sound effects synthesized with the Web Audio API, so there are no audio files to load. */
import { audioContext, noise, tone } from "../../lib/sound";
import { useSeaSettings } from "../store/settingsStore";

/** `v` is the player's volume, from just above 0 to 1. */
const SOUNDS = {
  click: (ctx: AudioContext, v: number) => tone(ctx, { from: 660, to: 880, length: 0.05, volume: 0.09 * v }),
  launch: (ctx: AudioContext, v: number) => {
    noise(ctx, { length: 0.5, volume: 0.16 * v, filter: "bandpass", from: 300, to: 2600 });
    tone(ctx, { from: 130, to: 390, length: 0.35, volume: 0.06 * v, wave: "sawtooth" });
  },
  impact: (ctx: AudioContext, v: number) => tone(ctx, { from: 170, to: 45, length: 0.22, volume: 0.35 * v, wave: "sine" }),
  splash: (ctx: AudioContext, v: number) => {
    noise(ctx, { length: 0.5, volume: 0.22 * v, filter: "lowpass", from: 3200, to: 300 });
    noise(ctx, { length: 0.25, volume: 0.07 * v, filter: "highpass", from: 1800, to: 4200, delay: 0.08 });
  },
  hit: (ctx: AudioContext, v: number) => {
    noise(ctx, { length: 0.4, volume: 0.45 * v, filter: "lowpass", from: 1700, to: 120 });
    tone(ctx, { from: 440, to: 220, length: 0.12, volume: 0.1 * v, wave: "square" });
  },
  destroyed: (ctx: AudioContext, v: number) => {
    noise(ctx, { length: 0.9, volume: 0.55 * v, filter: "lowpass", from: 1500, to: 60 });
    [330, 262, 196].forEach((from, i) =>
      tone(ctx, { from, delay: 0.15 + i * 0.13, length: 0.2, volume: 0.1 * v, wave: "square" }),
    );
  },
  victory: (ctx: AudioContext, v: number) =>
    [392, 523, 659, 784, 1047].forEach((from, i) =>
      tone(ctx, { from, delay: i * 0.1, length: i === 4 ? 0.6 : 0.16, volume: 0.15 * v }),
    ),
};

export type SoundName = keyof typeof SOUNDS;

export function playSound(...names: SoundName[]) {
  const { soundOn, volume } = useSeaSettings.getState();
  if (!soundOn || volume <= 0) return;
  const ctx = audioContext();
  if (ctx) names.forEach((name) => SOUNDS[name](ctx, volume));
}

/** Plays sound effects, respecting the sound and volume settings. */
export function useSound() {
  return playSound;
}
