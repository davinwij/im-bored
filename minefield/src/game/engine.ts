/**
 * Pure Minesweeper rules. A board is a flat, row-major array of cells.
 *
 * Functions never mutate their input, and they only create new objects for the
 * cells they change. A tile that subscribes to its own cell therefore re-renders
 * only when that cell changes, which keeps the 720-tile board fast.
 */

export interface Grid {
  rows: number;
  cols: number;
}

export interface Cell {
  mine: boolean;
  /** Number of mines in the eight surrounding cells. */
  adjacent: number;
  revealed: boolean;
  flagged: boolean;
  /** True for a mine the player stepped on. */
  exploded: boolean;
  /** Distance in steps from where the reveal started. Drives the cascade animation. */
  wave: number;
}

export function createCells({ rows, cols }: Grid): Cell[] {
  return Array.from({ length: rows * cols }, () => ({
    mine: false,
    adjacent: 0,
    revealed: false,
    flagged: false,
    exploded: false,
    wave: 0,
  }));
}

export function neighbors({ rows, cols }: Grid, index: number): number[] {
  const row = Math.floor(index / cols);
  const col = index % cols;
  const result: number[] = [];
  for (let r = Math.max(0, row - 1); r <= Math.min(rows - 1, row + 1); r++) {
    for (let c = Math.max(0, col - 1); c <= Math.min(cols - 1, col + 1); c++) {
      if (r !== row || c !== col) result.push(r * cols + c);
    }
  }
  return result;
}

/**
 * Picks mine positions that leave `safeIndex` and its neighbors clear, so the
 * first reveal always opens an area. If the board is too crowded for that, only
 * `safeIndex` itself is kept clear.
 */
export function pickMines(
  grid: Grid,
  count: number,
  safeIndex: number,
  random: () => number = Math.random,
): Set<number> {
  const total = grid.rows * grid.cols;
  const zone = new Set([safeIndex, ...neighbors(grid, safeIndex)]);
  const clear = total - zone.size >= count ? zone : new Set([safeIndex]);

  const candidates: number[] = [];
  for (let i = 0; i < total; i++) {
    if (!clear.has(i)) candidates.push(i);
  }

  // Partial Fisher-Yates shuffle: only as many positions as there are mines.
  const picks = Math.min(count, candidates.length);
  for (let i = 0; i < picks; i++) {
    const j = i + Math.floor(random() * (candidates.length - i));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }
  return new Set(candidates.slice(0, picks));
}

/** Returns the board with mines placed and every number filled in. Flags are kept. */
export function layMines(cells: readonly Cell[], grid: Grid, mines: ReadonlySet<number>): Cell[] {
  return cells.map((cell, index) => ({
    ...cell,
    mine: mines.has(index),
    adjacent: neighbors(grid, index).filter((n) => mines.has(n)).length,
  }));
}

export interface RevealResult {
  cells: Cell[];
  /** How many safe cells this action opened. */
  opened: number;
  /** Mines this action stepped on. */
  exploded: number[];
}

/**
 * Reveals the given cells. A cell that touches no mines also opens its
 * neighbors, and so on outward. Flagged cells stay closed.
 */
export function revealCells(cells: readonly Cell[], grid: Grid, starts: readonly number[]): RevealResult {
  const next = cells.slice();
  const exploded: number[] = [];
  let opened = 0;

  // Breadth-first, so `wave` is the shortest distance from a starting cell.
  const queue = starts.map((index) => ({ index, wave: 0 }));
  for (let head = 0; head < queue.length; head++) {
    const { index, wave } = queue[head];
    const cell = next[index];
    if (cell.revealed || cell.flagged) continue;

    if (cell.mine) {
      next[index] = { ...cell, revealed: true, exploded: true, wave };
      exploded.push(index);
      continue;
    }

    next[index] = { ...cell, revealed: true, wave };
    opened++;
    if (cell.adjacent === 0) {
      for (const n of neighbors(grid, index)) {
        if (!next[n].revealed && !next[n].flagged) queue.push({ index: n, wave: wave + 1 });
      }
    }
  }

  return { cells: next, opened, exploded };
}

/**
 * The cells that quick reveal (chording) would open: the hidden, unflagged
 * neighbors of a revealed number that already has exactly that many flags
 * around it. Returns an empty list when quick reveal does not apply.
 */
export function chordTargets(cells: readonly Cell[], grid: Grid, index: number): number[] {
  const cell = cells[index];
  if (!cell.revealed || cell.mine || cell.adjacent === 0) return [];
  const around = neighbors(grid, index);
  if (around.filter((n) => cells[n].flagged).length !== cell.adjacent) return [];
  return around.filter((n) => !cells[n].revealed && !cells[n].flagged);
}

/** Every safe cell is open. */
export function isCleared(cells: readonly Cell[]): boolean {
  return cells.every((cell) => cell.mine || cell.revealed);
}

/**
 * The flags sit on exactly the mines: every mine flagged and nothing else.
 * Only meaningful once mines have been placed.
 */
export function isFullyFlagged(cells: readonly Cell[]): boolean {
  return cells.every((cell) => cell.flagged === cell.mine);
}

/** The board as it looks after a win: safe cells open, mines flagged. */
export function completeBoard(cells: readonly Cell[], { cols }: Grid): Cell[] {
  return cells.map((cell, index) => {
    if (cell.mine) return cell.flagged ? cell : { ...cell, flagged: true };
    if (cell.revealed) return cell;
    const wave = Math.floor((Math.floor(index / cols) + (index % cols)) / 2);
    return { ...cell, revealed: true, flagged: false, wave };
  });
}
