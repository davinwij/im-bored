/** Pure rules of the game. A board is a flat, row-major array of 100 cells. */
import type { CellState, Ship, Shot } from "../types/game";

export const BOARD_SIZE = 10;
export const CELL_COUNT = BOARD_SIZE * BOARD_SIZE;
export const COLUMN_LABELS = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"];

/** The name of a cell, column letter then row number: index 31 is "B4". */
export function coordinateName(index: number): string {
  return `${COLUMN_LABELS[index % BOARD_SIZE]}${Math.floor(index / BOARD_SIZE) + 1}`;
}

export function createBoard(): CellState[] {
  return Array<CellState>(CELL_COUNT).fill("unknown");
}

/**
 * Fires at a cell and returns the new board with what happened. Returns null
 * for a cell that was already attacked.
 */
export function attack(
  fleet: readonly Ship[],
  cells: readonly CellState[],
  index: number,
): { cells: CellState[]; shot: Shot } | null {
  if (cells[index] !== "unknown") return null;

  const next = cells.slice();
  const ship = fleet.find((s) => s.cells.includes(index));
  if (!ship) {
    next[index] = "miss";
    return { cells: next, shot: { index, result: "miss", sunk: null } };
  }

  next[index] = "hit";
  if (!ship.cells.every((i) => next[i] === "hit")) {
    return { cells: next, shot: { index, result: "hit", sunk: null } };
  }
  for (const i of ship.cells) next[i] = "sunk";
  return { cells: next, shot: { index, result: "sunk", sunk: ship.id } };
}

export function isFleetDestroyed(fleet: readonly Ship[], cells: readonly CellState[]): boolean {
  return fleet.every((ship) => ship.cells.every((i) => cells[i] === "sunk"));
}

/** Hits as a percentage of shots. Zero before the first shot. */
export function accuracy(hits: number, shots: number): number {
  return shots === 0 ? 0 : (hits / shots) * 100;
}

export function formatAccuracy(percent: number): string {
  return `${Math.round(percent)}%`;
}
