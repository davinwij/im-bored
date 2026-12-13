/** Sound effects synthesized with the Web Audio API, so there are no audio files to load. */
import { useSettings } from "../store/settings";

let context: AudioContext | null = null;

export function audioContext(): AudioContext | null {
  if (typeof window === "undefined" || !("AudioContext" in window)) return null;
  context ??= new AudioContext();
  // Browsers start audio suspended until the player interacts with the page.
  if (context.state === "suspended") void context.resume();
  return context;
}

interface Tone {
  from: number;
  to?: number;
  delay?: number;
  length: number;
  volume: number;
  wave?: OscillatorType;
}

export function tone(ctx: AudioContext, { from, to, delay = 0, length, volume, wave = "triangle" }: Tone) {
  const start = ctx.currentTime + delay;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = wave;
  oscillator.frequency.setValueAtTime(from, start);
  if (to) oscillator.frequency.exponentialRampToValueAtTime(to, start + length);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  oscillator.connect(gain).connect(ctx.destination);
  oscillator.start(start);
  oscillator.stop(start + length + 0.02);
}

export interface Noise {
  length: number;
  volume: number;
  filter: BiquadFilterType;
  /** The filter sweeps between these frequencies. */
  from: number;
  to: number;
  delay?: number;
}

/** Filtered noise: the body of rockets, water and explosions. */
export function noise(ctx: AudioContext, { length, volume, filter, from, to, delay = 0 }: Noise) {
  const start = ctx.currentTime + delay;
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const biquad = ctx.createBiquadFilter();
  biquad.type = filter;
  biquad.frequency.setValueAtTime(from, start);
  biquad.frequency.exponentialRampToValueAtTime(to, start + length);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  source.connect(biquad).connect(gain).connect(ctx.destination);
  source.start(start);
}

/** A short burst of filtered noise: the body of the explosion. */
function rumble(ctx: AudioContext, length: number, volume: number) {
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) {
    samples[i] = (Math.random() * 2 - 1) * (1 - i / samples.length) ** 2;
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(1800, ctx.currentTime);
  filter.frequency.exponentialRampToValueAtTime(120, ctx.currentTime + length);
  const gain = ctx.createGain();
  gain.gain.value = volume;
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start();
}

const SOUNDS = {
  reveal: (ctx: AudioContext) => tone(ctx, { from: 520, to: 720, length: 0.07, volume: 0.12 }),
  cascade: (ctx: AudioContext) =>
    [440, 523, 622, 740].forEach((from, i) =>
      tone(ctx, { from, delay: i * 0.045, length: 0.09, volume: 0.08 }),
    ),
  flag: (ctx: AudioContext) => tone(ctx, { from: 330, to: 660, length: 0.09, volume: 0.05, wave: "square" }),
  unflag: (ctx: AudioContext) => tone(ctx, { from: 520, to: 260, length: 0.09, volume: 0.04, wave: "square" }),
  boom: (ctx: AudioContext) => {
    rumble(ctx, 0.75, 0.5);
    tone(ctx, { from: 150, to: 36, length: 0.6, volume: 0.35, wave: "sine" });
  },
  win: (ctx: AudioContext) =>
    [523, 659, 784, 1047].forEach((from, i) =>
      tone(ctx, { from, delay: i * 0.11, length: i === 3 ? 0.5 : 0.16, volume: 0.14 }),
    ),
};

export function playSound(name: keyof typeof SOUNDS) {
  if (!useSettings.getState().soundOn) return;
  const ctx = audioContext();
  if (ctx) SOUNDS[name](ctx);
}
