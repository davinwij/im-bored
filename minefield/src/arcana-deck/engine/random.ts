/**
 * Seeded random numbers (mulberry32). The same seed always gives the same
 * sequence, so a run can be replayed and every player gets the same Daily.
 */
export interface Rng {
  /** A number from 0 (included) to 1 (excluded). */
  next(): number;
  /** A whole number from min to max, both included. */
  int(min: number, max: number): number;
  chance(probability: number): boolean;
  pick<T>(items: readonly T[]): T;
  /** The state to store, to continue the sequence later. */
  readonly state: number;
}

export function createRng(state: number): Rng {
  let s = state >>> 0;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (min, max) => min + Math.floor(next() * (max - min + 1)),
    chance: (probability) => next() < probability,
    pick: (items) => items[Math.floor(next() * items.length)],
    get state() {
      return s;
    },
  };
}

/** Turns any text into a 32-bit seed (FNV-1a). */
export function hashSeed(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** A generator for one purpose, fixed by the run's seed: the same for every player of a seed. */
export const rngFor = (seed: string, ...parts: (string | number)[]) => createRng(hashSeed([seed, ...parts].join(":")));

const SEED_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** A short seed that is easy to read and share, such as "K7Q2-MX4D". */
export function randomSeed(random: () => number = Math.random): string {
  let seed = "";
  for (let i = 0; i < 8; i++) {
    if (i === 4) seed += "-";
    seed += SEED_LETTERS[Math.floor(random() * SEED_LETTERS.length)];
  }
  return seed;
}
