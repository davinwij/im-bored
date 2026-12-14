/** Soft, short sound effects synthesized with the Web Audio API. */
import { audioContext, noise, tone } from "../../lib/sound";
import { usePlinkoSettings } from "../store/settingsStore";

type Effect = (ctx: AudioContext, v: number, arg: number) => void;

/** C major pentatonic, so any two pegs in a row sound pleasant together. */
const PENTATONIC = [784, 880, 988, 1175, 1319, 1568, 1760];
let lastPegAt = 0;
let lastPegNote = -1;

const SOUNDS = {
  click: (ctx, v) => tone(ctx, { from: 900, to: 1100, length: 0.04, volume: 0.05 * v, wave: "sine" }),
  drop: (ctx, v) => {
    tone(ctx, { from: 520, to: 300, length: 0.11, volume: 0.07 * v, wave: "sine" });
    noise(ctx, { length: 0.08, volume: 0.03 * v, filter: "bandpass", from: 2400, to: 900 });
  },
  /** `arg` is the impact speed in px/s. */
  peg: (ctx, v, arg) => {
    const now = performance.now();
    // Never more than one tick every 28 ms, however many balls are bouncing.
    if (now - lastPegAt < 28) return;
    lastPegAt = now;
    let note = Math.floor(Math.random() * PENTATONIC.length);
    if (note === lastPegNote) note = (note + 1 + Math.floor(Math.random() * 3)) % PENTATONIC.length;
    lastPegNote = note;
    const loud = Math.min(1, 0.35 + arg / 700);
    tone(ctx, { from: PENTATONIC[note], length: 0.07, volume: 0.045 * v * loud, wave: "sine" });
  },
  wall: (ctx, v) => tone(ctx, { from: 220, to: 160, length: 0.05, volume: 0.035 * v, wave: "sine" }),
  boost: (ctx, v) => tone(ctx, { from: 500, to: 1500, length: 0.18, volume: 0.06 * v, wave: "sawtooth" }),
  bounce: (ctx, v) => tone(ctx, { from: 260, to: 700, length: 0.15, volume: 0.07 * v, wave: "sine" }),
  magnet: (ctx, v) => tone(ctx, { from: 160, to: 240, length: 0.22, volume: 0.05 * v, wave: "sine" }),
  chaos: (ctx, v) => {
    [0, 0.045, 0.09].forEach((delay) =>
      tone(ctx, { from: 400 + Math.random() * 1000, delay, length: 0.06, volume: 0.045 * v, wave: "square" }),
    );
  },
  bonus: (ctx, v) =>
    [1047, 1568].forEach((from, i) => tone(ctx, { from, delay: i * 0.07, length: 0.18, volume: 0.06 * v, wave: "sine" })),
  /** `arg` is the slot's multiplier: bigger payouts ring higher. */
  land: (ctx, v, arg) => {
    const from = 330 + Math.min(arg, 10) * 40;
    tone(ctx, { from, length: 0.22, volume: 0.07 * v, wave: "sine" });
    noise(ctx, { length: 0.06, volume: 0.04 * v, filter: "lowpass", from: 900, to: 300 });
  },
  celebrate: (ctx, v) =>
    [523, 659, 784, 1047, 1319].forEach((from, i) =>
      tone(ctx, { from, delay: i * 0.07, length: i === 4 ? 0.6 : 0.16, volume: 0.07 * v, wave: "sine" }),
    ),
  /** `arg` is the combo level. */
  combo: (ctx, v, arg) => {
    const base = 440 * 2 ** (Math.min(arg, 8) / 12);
    [0, 4, 7].forEach((semi, i) =>
      tone(ctx, { from: base * 2 ** (semi / 12), delay: i * 0.05, length: 0.14, volume: 0.05 * v, wave: "triangle" }),
    );
  },
  nearMiss: (ctx, v) => tone(ctx, { from: 700, to: 420, length: 0.22, volume: 0.05 * v, wave: "sine" }),
  gameOver: (ctx, v) =>
    [392, 330, 262].forEach((from, i) =>
      tone(ctx, { from, delay: i * 0.16, length: i === 2 ? 0.5 : 0.2, volume: 0.06 * v, wave: "sine" }),
    ),
  newBest: (ctx, v) =>
    [659, 784, 988, 1319].forEach((from, i) =>
      tone(ctx, { from, delay: i * 0.09, length: i === 3 ? 0.55 : 0.16, volume: 0.07 * v, wave: "sine" }),
    ),
  tick: (ctx, v) => tone(ctx, { from: 1200, length: 0.05, volume: 0.04 * v, wave: "square" }),
} satisfies Record<string, Effect>;

export type SoundName = keyof typeof SOUNDS;

/** `arg` means something different for each sound; see above. */
export function playSound(name: SoundName, arg = 0) {
  const { soundOn, volume } = usePlinkoSettings.getState();
  if (!soundOn || volume <= 0) return;
  const ctx = audioContext();
  if (ctx) SOUNDS[name](ctx, volume, arg);
}
