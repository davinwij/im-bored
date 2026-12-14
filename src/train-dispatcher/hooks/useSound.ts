/** Sound effects, synthesized with the Web Audio API. */
import { audioContext, noise, tone } from "../../lib/sound";
import { useDispatcherSettings } from "../store/settingsStore";

const chime = (ctx: AudioContext, notes: number[], gap: number, volume: number, wave: OscillatorType = "sine") =>
  notes.forEach((from, i) => tone(ctx, { from, delay: i * gap, length: i === notes.length - 1 ? 0.45 : 0.14, volume, wave }));

const SOUNDS = {
  station: (ctx: AudioContext) => chime(ctx, [784, 1047], 0.08, 0.05),
  connect: (ctx: AudioContext) => chime(ctx, [392, 494, 587], 0.06, 0.07, "triangle"),
  edit: (ctx: AudioContext) => tone(ctx, { from: 520, to: 640, length: 0.08, volume: 0.05 }),
  remove: (ctx: AudioContext) => tone(ctx, { from: 420, to: 260, length: 0.12, volume: 0.05 }),
  depart: (ctx: AudioContext) => {
    noise(ctx, { length: 0.25, volume: 0.012, filter: "bandpass", from: 900, to: 400 });
    tone(ctx, { from: 180, to: 240, length: 0.25, volume: 0.015, wave: "sine" });
  },
  arrive: (ctx: AudioContext) => tone(ctx, { from: 988, length: 0.18, volume: 0.012, wave: "sine" }),
  deliver: (ctx: AudioContext, combo = 1) =>
    tone(ctx, { from: 880 * 2 ** (Math.min(combo - 1, 8) / 12), length: 0.12, volume: 0.035, wave: "triangle" }),
  upgrade: (ctx: AudioContext) => chime(ctx, [523, 659, 784, 1047], 0.08, 0.07, "triangle"),
  warning: (ctx: AudioContext) => chime(ctx, [440, 349], 0.16, 0.035, "square"),
  gameover: (ctx: AudioContext) => chime(ctx, [523, 440, 349, 262], 0.18, 0.07),
  win: (ctx: AudioContext) => chime(ctx, [523, 659, 784, 1047, 1319], 0.1, 0.08),
  click: (ctx: AudioContext) => tone(ctx, { from: 1400, length: 0.03, volume: 0.025, wave: "square" }),
};

export type SoundName = keyof typeof SOUNDS;

/** Busy sounds are spaced out so a big network does not turn into noise. */
const MIN_GAP: Partial<Record<SoundName, number>> = { depart: 0.5, arrive: 0.35, deliver: 0.07, warning: 1.5 };
const lastPlayed: Partial<Record<SoundName, number>> = {};

export function playSound(name: SoundName, arg?: number) {
  if (!useDispatcherSettings.getState().soundOn) return;
  const ctx = audioContext();
  if (!ctx) return;
  const gap = MIN_GAP[name];
  if (gap) {
    if (ctx.currentTime - (lastPlayed[name] ?? -Infinity) < gap) return;
    lastPlayed[name] = ctx.currentTime;
  }
  SOUNDS[name](ctx, arg);
}
