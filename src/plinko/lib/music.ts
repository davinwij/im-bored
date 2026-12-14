import { audioContext } from "../../lib/sound";

/**
 * A quiet looping pad and arpeggio, made with the Web Audio API.
 * Four chords, 78 bpm. It never repeats exactly: each arpeggio note is chosen at random.
 */
const CHORDS = [
  [220.0, 261.63, 329.63, 392.0], // Am7
  [174.61, 220.0, 261.63, 329.63], // Fmaj7
  [196.0, 246.94, 293.66, 392.0], // G
  [164.81, 207.65, 246.94, 329.63], // E
];
const BEAT = 60 / 78;
const AHEAD = 0.25;

let master: GainNode | null = null;
let timer: ReturnType<typeof setInterval> | null = null;
let nextBeat = 0;
let beatIndex = 0;

function note(ctx: AudioContext, freq: number, start: number, length: number, volume: number, wave: OscillatorType) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = wave;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + Math.min(0.08, length / 3));
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  osc.connect(gain).connect(master!);
  osc.start(start);
  osc.stop(start + length + 0.05);
}

function schedule(ctx: AudioContext) {
  while (nextBeat < ctx.currentTime + AHEAD) {
    const bar = Math.floor(beatIndex / 4) % CHORDS.length;
    const chord = CHORDS[bar];
    if (beatIndex % 4 === 0) {
      note(ctx, chord[0] / 2, nextBeat, BEAT * 4.2, 0.05, "sine");
      note(ctx, chord[1], nextBeat, BEAT * 4.2, 0.018, "triangle");
    }
    if (Math.random() < 0.8) {
      const pick = chord[Math.floor(Math.random() * chord.length)] * 2;
      note(ctx, pick, nextBeat, BEAT * 1.4, 0.022, "sine");
    }
    nextBeat += BEAT;
    beatIndex++;
  }
}

export function startMusic(volume: number) {
  const ctx = audioContext();
  if (!ctx) return;
  if (!master) {
    master = ctx.createGain();
    master.connect(ctx.destination);
  }
  master.gain.setTargetAtTime(volume, ctx.currentTime, 0.2);
  if (timer) return;
  nextBeat = ctx.currentTime + 0.05;
  timer = setInterval(() => schedule(ctx), 80);
}

export function setMusicVolume(volume: number) {
  if (master && timer) master.gain.setTargetAtTime(volume, master.context.currentTime, 0.1);
}

export function stopMusic() {
  if (timer) clearInterval(timer);
  timer = null;
  if (master) master.gain.setTargetAtTime(0, master.context.currentTime, 0.08);
}
