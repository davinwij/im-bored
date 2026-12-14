/** Shapes of a hand, worked out on counts of the 34 playing kinds. */
import { isSuited, isTerminalOrHonor, rankOf } from "../../data/tiles";
import type { Kind, PatternKey } from "../../types/mahjong";

export interface SetShape {
  type: "chow" | "pong";
  /** The lowest kind in the set. */
  kind: Kind;
}

export interface Decomposition {
  sets: SetShape[];
  pair: Kind;
}

const chowStarts = (counts: number[], k: Kind) =>
  isSuited(k) && rankOf(k) <= 7 && counts[k + 1] > 0 && counts[k + 2] > 0;

/** Every way to read the tiles as `setsNeeded` sets and one pair. */
export function decompose(counts: number[], setsNeeded: number): Decomposition[] {
  const total = counts.reduce((a, b) => a + b, 0);
  if (total !== setsNeeded * 3 + 2) return [];
  const work = counts.slice();
  const out: Decomposition[] = [];
  const sets: SetShape[] = [];

  // Always use the lowest remaining kind, so each reading is found once.
  const step = (from: number, pair: Kind | null) => {
    let k = from;
    while (k < 34 && work[k] === 0) k++;
    if (k === 34) {
      if (pair !== null && sets.length === setsNeeded) out.push({ sets: [...sets], pair });
      return;
    }
    if (pair === null && work[k] >= 2) {
      work[k] -= 2;
      step(k, k);
      work[k] += 2;
    }
    if (sets.length >= setsNeeded) return;
    if (work[k] >= 3) {
      work[k] -= 3;
      sets.push({ type: "pong", kind: k });
      step(k, pair);
      sets.pop();
      work[k] += 3;
    }
    if (chowStarts(work, k)) {
      work[k]--, work[k + 1]--, work[k + 2]--;
      sets.push({ type: "chow", kind: k });
      step(k, pair);
      sets.pop();
      work[k]++, work[k + 1]++, work[k + 2]++;
    }
  };
  step(0, null);
  return out;
}

export const isSevenPairs = (counts: number[]) =>
  counts.reduce((a, b) => a + b, 0) === 14 && counts.every((c) => c % 2 === 0);

export const isThirteenOrphans = (counts: number[]) =>
  counts.reduce((a, b) => a + b, 0) === 14 &&
  counts.every((c, k) => (isTerminalOrHonor(k) ? c === 1 || c === 2 : c === 0));

export function isWinningShape(counts: number[], meldCount: number, patterns: Record<PatternKey, boolean>): boolean {
  if (meldCount === 0) {
    if (patterns.sevenPairs && isSevenPairs(counts)) return true;
    if (patterns.thirteenOrphans && isThirteenOrphans(counts)) return true;
  }
  return decompose(counts, 4 - meldCount).length > 0;
}

/* ---------- Shanten: how many tiles short of ready (0 ready, -1 complete) ---------- */

/** best[pair][sets] = most partial sets, or -1 if unreachable. Flattened to 10 slots. */
type Table = number[];
const slot = (pair: number, sets: number) => pair * 5 + sets;
const emptyTable = (): Table => new Array(10).fill(-1);

function put(table: Table, pair: number, sets: number, partials: number) {
  const i = slot(pair, Math.min(sets, 4));
  if (partials > table[i]) table[i] = partials;
}

function addShifted(into: Table, from: Table, pair: number, sets: number, partials: number) {
  for (let p = 0; p < 2; p++) {
    if (p + pair > 1) continue;
    for (let s = 0; s < 5; s++) {
      const value = from[slot(p, s)];
      if (value >= 0) put(into, p + pair, s + sets, value + partials);
    }
  }
}

const POW5 = [1, 5, 25, 125, 625, 3125, 15625, 78125, 390625];
const suitMemo = new Map<number, Table>();
const EMPTY = emptyTable();
EMPTY[0] = 0;

function suitTable(c: number[], key: number): Table {
  if (key === 0) return EMPTY;
  const cached = suitMemo.get(key);
  if (cached) return cached;
  let i = 0;
  while (c[i] === 0) i++;
  const table = emptyTable();
  const use = (offsets: number[], pair: number, sets: number, partials: number) => {
    let next = key;
    for (const o of offsets) c[i + o]--, (next -= POW5[i + o]);
    addShifted(table, suitTable(c, next), pair, sets, partials);
    for (const o of offsets) c[i + o]++;
  };
  use([0], 0, 0, 0); // left over
  if (c[i] >= 3) use([0, 0, 0], 0, 1, 0);
  if (c[i] >= 2) {
    use([0, 0], 1, 0, 0);
    use([0, 0], 0, 0, 1);
  }
  if (i < 7 && c[i + 1] > 0 && c[i + 2] > 0) use([0, 1, 2], 0, 1, 0);
  if (i < 8 && c[i + 1] > 0) use([0, 1], 0, 0, 1);
  if (i < 7 && c[i + 2] > 0) use([0, 2], 0, 0, 1);
  suitMemo.set(key, table);
  return table;
}

export function standardShanten(counts: number[], meldCount: number): number {
  let table = emptyTable();
  table[slot(0, Math.min(meldCount, 4))] = 0;
  for (let suit = 0; suit < 3; suit++) {
    const c = counts.slice(suit * 9, suit * 9 + 9);
    let key = 0;
    for (let i = 0; i < 9; i++) key += c[i] * POW5[i];
    if (key === 0) continue;
    const part = suitTable(c, key);
    const merged = emptyTable();
    for (let p = 0; p < 2; p++)
      for (let s = 0; s < 5; s++) if (table[slot(p, s)] >= 0) addShifted(merged, part, p, s, table[slot(p, s)]);
    table = merged;
  }
  for (let k = 27; k < 34; k++) {
    const n = counts[k];
    if (n < 2) continue;
    const merged = table.slice();
    if (n >= 3) addShifted(merged, table, 0, 1, 0);
    else {
      addShifted(merged, table, 1, 0, 0);
      addShifted(merged, table, 0, 0, 1);
    }
    table = merged;
  }
  let best = 8;
  for (let p = 0; p < 2; p++)
    for (let s = 0; s < 5; s++) {
      const partials = table[slot(p, s)];
      if (partials >= 0) best = Math.min(best, 8 - 2 * s - Math.min(partials, 4 - s) - p);
    }
  return best;
}

export function shanten(counts: number[], meldCount: number, patterns: Record<PatternKey, boolean>): number {
  let best = standardShanten(counts, meldCount);
  if (meldCount > 0) return best;
  if (patterns.sevenPairs) {
    let pairs = 0;
    for (const c of counts) pairs += c >> 1;
    best = Math.min(best, 6 - pairs);
  }
  if (patterns.thirteenOrphans) {
    let kinds = 0;
    let pair = 0;
    counts.forEach((c, k) => {
      if (c === 0 || !isTerminalOrHonor(k)) return;
      kinds++;
      if (c > 1) pair = 1;
    });
    best = Math.min(best, 13 - kinds - pair);
  }
  return best;
}
