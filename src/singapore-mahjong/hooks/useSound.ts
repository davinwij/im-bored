/** Tile sounds synthesized with the Web Audio API. */
import { audioContext, noise, tone } from "../../lib/sound";
import { useMahjongSettings } from "../store/settingsStore";

/** A hard little tile hitting wood. */
function clack(ctx: AudioContext, delay = 0, volume = 0.12, pitch = 1) {
  noise(ctx, { length: 0.045, volume, filter: "bandpass", from: 3200 * pitch, to: 1800 * pitch, delay });
  tone(ctx, { from: 900 * pitch, to: 420 * pitch, length: 0.05, volume: volume * 0.5, wave: "triangle", delay });
}
const chime = (ctx: AudioContext, notes: number[], gap: number, volume = 0.09) =>
  notes.forEach((from, i) =>
    tone(ctx, { from, delay: i * gap, length: i === notes.length - 1 ? 0.5 : 0.16, volume, wave: "sine" }),
  );

const SOUNDS = {
  draw: (ctx: AudioContext) => clack(ctx, 0, 0.05, 1.3),
  discard: (ctx: AudioContext) => clack(ctx, 0, 0.16),
  flower: (ctx: AudioContext) => chime(ctx, [1175, 1568], 0.07, 0.06),
  chow: (ctx: AudioContext) => [0, 0.06, 0.12].forEach((d, i) => clack(ctx, d, 0.11, 1 + i * 0.12)),
  pong: (ctx: AudioContext) => {
    [0, 0.05, 0.1].forEach((d) => clack(ctx, d, 0.14));
    chime(ctx, [523, 659], 0.09);
  },
  kong: (ctx: AudioContext) => {
    [0, 0.045, 0.09, 0.135].forEach((d) => clack(ctx, d, 0.14, 0.85));
    chime(ctx, [392, 523, 659], 0.09);
  },
  win: (ctx: AudioContext) => chime(ctx, [523, 659, 784, 1047, 1319], 0.1, 0.12),
  celebrate: (ctx: AudioContext) => chime(ctx, [784, 988, 1175, 1568, 1175, 1568], 0.12, 0.1),
  lose: (ctx: AudioContext) => chime(ctx, [392, 330, 262], 0.16, 0.08),
  exhausted: (ctx: AudioContext) => chime(ctx, [330, 330], 0.18, 0.07),
  select: (ctx: AudioContext) => clack(ctx, 0, 0.04, 1.6),
};

export type SoundName = keyof typeof SOUNDS;

export function playSound(name: SoundName) {
  if (!useMahjongSettings.getState().soundOn) return;
  const ctx = audioContext();
  if (ctx) SOUNDS[name](ctx);
}
