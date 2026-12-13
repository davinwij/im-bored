/** Rules for putting your own ships on the board. */
import type { Orientation, Ship, ShipType } from "../types/game";
import { BOARD_SIZE } from "./gameLogic";

/**
 * The ship with its top or left end on a square. Near the far edge it slides
 * back so the whole ship stays on the board.
 */
export function shipAt(type: ShipType, index: number, orientation: Orientation): Ship {
  const across = orientation === "horizontal";
  const row = Math.min(Math.floor(index / BOARD_SIZE), BOARD_SIZE - (across ? 1 : type.size));
  const col = Math.min(index % BOARD_SIZE, BOARD_SIZE - (across ? type.size : 1));
  const start = row * BOARD_SIZE + col;
  const cells = Array.from({ length: type.size }, (_, i) => start + i * (across ? 1 : BOARD_SIZE));
  return { id: type.id, name: type.name, size: type.size, row, col, orientation, cells };
}

/** True if the ship doesn't overlap another one. Its own old position doesn't count. */
export function fits(fleet: readonly Ship[], ship: Ship): boolean {
  return fleet.every((other) => other.id === ship.id || !other.cells.some((c) => ship.cells.includes(c)));
}

/** Where a ship sits on a 10 × 10 CSS grid. */
export function gridPlace({ row, col, size, orientation }: Ship) {
  const across = orientation === "horizontal";
  return {
    gridColumn: `${col + 1} / span ${across ? size : 1}`,
    gridRow: `${row + 1} / span ${across ? 1 : size}`,
  };
}
