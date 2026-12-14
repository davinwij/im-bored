/** A small seeded generator (mulberry32) whose state lives in the game, so a run can be replayed. */

export interface HasRng {
  rng: number;
}

/** The next number in [0, 1), advancing the state stored on `holder`. */
export function random(holder: HasRng): number {
  holder.rng = (holder.rng + 0x6d2b79f5) >>> 0;
  let t = holder.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export const randomInt = (holder: HasRng, n: number) => Math.floor(random(holder) * n);

export function pick<T>(holder: HasRng, items: readonly T[]): T {
  return items[randomInt(holder, items.length)];
}

/** Fisher-Yates, on a copy. */
export function shuffle<T>(holder: HasRng, items: readonly T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = randomInt(holder, i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** A 32-bit hash of a string (FNV-1a), for seeds made from text such as a date. */
export function hashString(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export const randomSeed = () => Math.floor(Math.random() * 2 ** 32);
