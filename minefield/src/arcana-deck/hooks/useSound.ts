/** Sound effects synthesized with the Web Audio API. */
import { audioContext, noise, tone } from "../../lib/sound";
import { useArcanaSettings } from "../store/settingsStore";

type Effect = (ctx: AudioContext, v: number, step: number) => void;

/** `v` is the player's volume; `step` raises the pitch of scoring ticks as a hand builds. */
const SOUNDS = {
  click: (ctx, v) => tone(ctx, { from: 820, to: 980, length: 0.04, volume: 0.04 * v }),
  select: (ctx, v) => tone(ctx, { from: 660, to: 880, length: 0.06, volume: 0.05 * v, wave: "sine" }),
  deselect: (ctx, v) => tone(ctx, { from: 700, to: 520, length: 0.06, volume: 0.04 * v, wave: "sine" }),
  draw: (ctx, v) => noise(ctx, { length: 0.1, volume: 0.07 * v, filter: "bandpass", from: 4200, to: 1500 }),
  shuffle: (ctx, v) => {
    for (let i = 0; i < 8; i++) noise(ctx, { length: 0.05, volume: 0.05 * v, filter: "bandpass", from: 3400, to: 1900, delay: i * 0.04 });
  },
  play: (ctx, v) => {
    noise(ctx, { length: 0.16, volume: 0.08 * v, filter: "bandpass", from: 2400, to: 700 });
    tone(ctx, { from: 220, to: 330, length: 0.18, volume: 0.05 * v, wave: "sine" });
  },
  discard: (ctx, v) => noise(ctx, { length: 0.2, volume: 0.07 * v, filter: "lowpass", from: 2600, to: 400 }),
  tick: (ctx, v, step) => tone(ctx, { from: 440 * 2 ** (Math.min(step, 24) / 12), length: 0.07, volume: 0.045 * v, wave: "triangle" }),
  mult: (ctx, v, step) => {
    const f = 330 * 2 ** (Math.min(step, 24) / 12);
    tone(ctx, { from: f, to: f * 1.5, length: 0.12, volume: 0.05 * v, wave: "square" });
  },
  relic: (ctx, v) => {
    tone(ctx, { from: 1046, length: 0.18, volume: 0.04 * v, wave: "sine" });
    tone(ctx, { from: 1568, delay: 0.05, length: 0.22, volume: 0.03 * v, wave: "sine" });
  },
  combo: (ctx, v) => [392, 494, 587].forEach((from, i) => tone(ctx, { from, delay: i * 0.06, length: 0.25, volume: 0.05 * v, wave: "sine" })),
  total: (ctx, v) => {
    tone(ctx, { from: 196, to: 392, length: 0.35, volume: 0.07 * v, wave: "sine" });
    noise(ctx, { length: 0.3, volume: 0.05 * v, filter: "highpass", from: 3000, to: 6000 });
  },
  coin: (ctx, v) => {
    tone(ctx, { from: 1800, length: 0.05, volume: 0.04 * v, wave: "sine" });
    tone(ctx, { from: 2400, delay: 0.05, length: 0.08, volume: 0.035 * v, wave: "sine" });
  },
  boss: (ctx, v) => {
    tone(ctx, { from: 110, to: 82, length: 0.9, volume: 0.09 * v, wave: "sawtooth" });
    noise(ctx, { length: 0.9, volume: 0.05 * v, filter: "lowpass", from: 600, to: 120 });
  },
  clear: (ctx, v) => [523, 659, 784, 1047].forEach((from, i) => tone(ctx, { from, delay: i * 0.08, length: i === 3 ? 0.45 : 0.14, volume: 0.06 * v, wave: "sine" })),
  victory: (ctx, v) =>
    [392, 523, 659, 784, 1047, 1319].forEach((from, i) => tone(ctx, { from, delay: i * 0.11, length: i === 5 ? 0.8 : 0.2, volume: 0.06 * v, wave: "sine" })),
  defeat: (ctx, v) => [392, 330, 262, 196].forEach((from, i) => tone(ctx, { from, delay: i * 0.18, length: 0.4, volume: 0.05 * v, wave: "sine" })),
  error: (ctx, v) => tone(ctx, { from: 200, to: 150, length: 0.15, volume: 0.05 * v, wave: "square" }),
} satisfies Record<string, Effect>;

export type SoundName = keyof typeof SOUNDS;

export function playSound(name: SoundName, step = 0) {
  const { soundOn, volume } = useArcanaSettings.getState();
  if (!soundOn || volume <= 0) return;
  const ctx = audioContext();
  if (ctx) SOUNDS[name](ctx, volume, step);
}
