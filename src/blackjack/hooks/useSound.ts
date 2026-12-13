/** Soft, short sound effects synthesized with the Web Audio API. */
import { audioContext, noise, tone } from "../../lib/sound";
import { useBjSettings } from "../store/settingsStore";

type Effect = (ctx: AudioContext, v: number, at: number) => void;

/** `v` is the player's volume, `at` a delay in seconds. */
const SOUNDS = {
  click: (ctx, v, at) => tone(ctx, { from: 900, to: 1100, delay: at, length: 0.04, volume: 0.05 * v }),
  chip: (ctx, v, at) => {
    tone(ctx, { from: 2600, delay: at, length: 0.03, volume: 0.06 * v, wave: "sine" });
    tone(ctx, { from: 3100, delay: at + 0.035, length: 0.025, volume: 0.04 * v, wave: "sine" });
    noise(ctx, { length: 0.05, volume: 0.05 * v, filter: "highpass", from: 3000, to: 5000, delay: at });
  },
  place: (ctx, v, at) => {
    noise(ctx, { length: 0.07, volume: 0.09 * v, filter: "bandpass", from: 1800, to: 900, delay: at });
    tone(ctx, { from: 1400, to: 900, delay: at, length: 0.05, volume: 0.04 * v, wave: "sine" });
  },
  deal: (ctx, v, at) => noise(ctx, { length: 0.13, volume: 0.1 * v, filter: "bandpass", from: 5000, to: 1400, delay: at }),
  flip: (ctx, v, at) => {
    noise(ctx, { length: 0.07, volume: 0.08 * v, filter: "highpass", from: 2500, to: 1200, delay: at });
    tone(ctx, { from: 700, delay: at + 0.05, length: 0.03, volume: 0.03 * v, wave: "sine" });
  },
  shuffle: (ctx, v, at) => {
    for (let i = 0; i < 9; i++) {
      noise(ctx, { length: 0.05, volume: 0.06 * v, filter: "bandpass", from: 3500, to: 2000, delay: at + i * 0.035 });
    }
  },
  blackjack: (ctx, v, at) =>
    [659, 784, 988, 1319].forEach((from, i) =>
      tone(ctx, { from, delay: at + i * 0.08, length: i === 3 ? 0.55 : 0.18, volume: 0.07 * v, wave: "sine" }),
    ),
  win: (ctx, v, at) =>
    [523, 659, 784].forEach((from, i) =>
      tone(ctx, { from, delay: at + i * 0.09, length: i === 2 ? 0.4 : 0.14, volume: 0.06 * v, wave: "sine" }),
    ),
  lose: (ctx, v, at) =>
    [330, 262].forEach((from, i) =>
      tone(ctx, { from, delay: at + i * 0.16, length: 0.3, volume: 0.05 * v, wave: "sine" }),
    ),
  push: (ctx, v, at) => tone(ctx, { from: 440, delay: at, length: 0.25, volume: 0.04 * v, wave: "sine" }),
  dealerBust: (ctx, v, at) => {
    tone(ctx, { from: 300, to: 900, delay: at, length: 0.25, volume: 0.05 * v, wave: "sine" });
    [784, 1047].forEach((from, i) =>
      tone(ctx, { from, delay: at + 0.22 + i * 0.1, length: i ? 0.45 : 0.15, volume: 0.06 * v, wave: "sine" }),
    );
  },
} satisfies Record<string, Effect>;

export type SoundName = keyof typeof SOUNDS;

export function playSound(name: SoundName, delaySeconds = 0) {
  const { soundOn, volume } = useBjSettings.getState();
  if (!soundOn || volume <= 0) return;
  const ctx = audioContext();
  if (ctx) SOUNDS[name](ctx, volume, delaySeconds);
}
