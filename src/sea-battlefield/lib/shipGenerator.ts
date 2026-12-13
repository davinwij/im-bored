import type { Orientation, Ship, ShipType } from "../types/game";
import { BOARD_SIZE } from "./gameLogic";

export const FLEET: readonly ShipType[] = [
  { id: "carrier", name: "Aircraft Carrier", size: 5 },
  { id: "battleship", name: "Battleship", size: 4 },
  { id: "cruiser", name: "Cruiser", size: 3 },
  { id: "submarine", name: "Submarine", size: 3 },
  { id: "destroyer", name: "Destroyer", size: 2 },
];

type Placement = Pick<Ship, "row" | "col" | "orientation" | "cells">;

/** Every way a ship of this size fits on the board, in both orientations. */
export function allPlacements(size: number): Placement[] {
  const placements: Placement[] = [];
  for (const orientation of ["horizontal", "vertical"] satisfies Orientation[]) {
    const across = orientation === "horizontal";
    for (let row = 0; row <= BOARD_SIZE - (across ? 1 : size); row++) {
      for (let col = 0; col <= BOARD_SIZE - (across ? size : 1); col++) {
        const start = row * BOARD_SIZE + col;
        const cells = Array.from({ length: size }, (_, i) => start + i * (across ? 1 : BOARD_SIZE));
        placements.push({ row, col, orientation, cells });
      }
    }
  }
  return placements;
}

/**
 * Places the fleet uniformly at random: every legal arrangement is equally
 * likely.
 *
 * Each ship picks any spot on its own, and if two ships collide the whole fleet
 * is thrown away and drawn again. Moving only the colliding ship would be
 * quicker, but it makes some arrangements more likely than others. A good share
 * of draws are legal, so this takes only a few tries.
 */
export function generateFleet(random: () => number = Math.random): Ship[] {
  const options = FLEET.map((ship) => allPlacements(ship.size));

  draw: for (;;) {
    const taken = new Set<number>();
    const fleet: Ship[] = [];
    for (let i = 0; i < FLEET.length; i++) {
      const spot = options[i][Math.floor(random() * options[i].length)];
      if (spot.cells.some((cell) => taken.has(cell))) continue draw;
      spot.cells.forEach((cell) => taken.add(cell));
      fleet.push({ ...FLEET[i], ...spot });
    }
    return fleet;
  }
}
